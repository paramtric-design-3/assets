"""Converts a design canvas page (.dc.html) into a React page for the Asset Manager app.

Output per page: <Name>.tsx (the markup as JSX), <Name>.logic.js (the page's logic class, as written in the
template) and <Name>.css (the page's own styles, scoped under .p-<name>). The markup keeps every class, inline
style and attribute of the template, so the app looks exactly like the canvas."""
import json, re, sys
from pathlib import Path

ROUTES = {
    'Main.dc.html': '#/objecten', 'Detail.dc.html': '#/objecten/aspen-armchair', 'Settings.dc.html': '#/projecten/woning-bloemendaal',
    'Instellingen.dc.html': '#/instellingen', 'Tools.dc.html': '#/tools', 'Reader.dc.html': '#/lezen', 'Editor.dc.html': '#/bewerken',
    'SiteAnalyse.dc.html': '#/tools/site-analyse',
}
BOOL = {'hidden', 'disabled', 'checked', 'selected', 'readonly', 'required', 'multiple', 'autofocus', 'open', 'novalidate'}
VOID = {'input', 'img', 'br', 'hr', 'meta', 'link', 'source', 'col', 'area', 'wbr'}
RENAME = {'class': 'className', 'for': 'htmlFor', 'tabindex': 'tabIndex', 'readonly': 'readOnly', 'maxlength': 'maxLength',
          'colspan': 'colSpan', 'rowspan': 'rowSpan', 'contenteditable': 'contentEditable', 'spellcheck': 'spellCheck',
          'autocomplete': 'autoComplete', 'autofocus': 'autoFocus', 'enctype': 'encType', 'novalidate': 'noValidate',
          'class-name': 'className', 'default-value': 'defaultValue', 'default-checked': 'defaultChecked', 'xlink:href': 'xlinkHref',
          'srcset': 'srcSet', 'crossorigin': 'crossOrigin', 'datetime': 'dateTime', 'inputmode': 'inputMode', 'enterkeyhint': 'enterKeyHint'}
HOLE = re.compile(r'\{\{\s*([^}]*?)\s*\}\}')
TAG = re.compile(r'<([a-zA-Z][\w:.-]*)((?:\s+[^\s=/>]+(?:\s*=\s*(?:"[^"]*"|\'[^\']*\'))?)*)\s*(/?)>', re.S)
ATTR = re.compile(r'([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|\'([^\']*)\'))?')


def camel(name):
    return re.sub(r'-([a-z])', lambda m: m.group(1).upper(), name)


class Node:
    def __init__(self, tag, attrs, children=None):
        self.tag, self.attrs, self.children = tag, attrs, children if children is not None else []


def parse(src):
    root, stack, i = Node('#root', []), [], 0
    stack.append(root)
    while i < len(src):
        if src.startswith('<!--', i):
            j = src.index('-->', i); i = j + 3; continue
        if src.startswith('</', i):
            j = src.index('>', i); name = src[i + 2:j].strip()
            while stack[-1].tag != name:
                if len(stack) == 1: raise SystemExit(f'unbalanced </{name}> at {i}')
                stack.pop()
            stack.pop(); i = j + 1; continue
        if src[i] == '<':
            m = TAG.match(src, i)
            if not m: raise SystemExit(f'cannot parse tag at {i}: {src[i:i+80]!r}')
            name, attr_text, selfclose = m.group(1), m.group(2), m.group(3)
            attrs = [(a.group(1), a.group(2) if a.group(2) is not None else a.group(3)) for a in ATTR.finditer(attr_text)]
            node = Node(name, attrs)
            stack[-1].children.append(node)
            if not selfclose and name.lower() not in VOID: stack.append(node)
            i = m.end(); continue
        j = src.find('<', i)
        j = len(src) if j < 0 else j
        stack[-1].children.append(src[i:j]); i = j
    return root


def expr(path, scope):
    """A template hole: a plain path like sel.name. Loop variables stay as they are, the rest reads from v."""
    if path in ('true', 'false', 'null'): return path
    if re.fullmatch(r'-?\d+(\.\d+)?', path): return path
    parts = path.split('.')
    head = parts[0] if parts[0] in scope else 'v.' + parts[0]
    return head + ''.join('?.' + p for p in parts[1:])


def value(text, scope, as_string=False):
    """An attribute value with holes: one hole is the value itself, mixed text becomes a template string."""
    holes = list(HOLE.finditer(text))
    if len(holes) == 1 and holes[0].group(0) == text.strip():
        e = expr(holes[0].group(1), scope)
        return '{' + (f'String({e} ?? "")' if as_string else e) + '}'
    if not holes:
        return '{' + json.dumps(text, ensure_ascii=False) + '}' if re.search(r'["\\\n]', text) else '"' + text + '"'
    out, last = '', 0
    for h in holes:
        out += text[last:h.start()].replace('`', '\\`').replace('${', '\\${') + '${' + expr(h.group(1), scope) + ' ?? ""}'
        last = h.end()
    out += text[last:].replace('`', '\\`').replace('${', '\\${')
    return '{`' + out + '`}'


def style(text, scope):
    items = []
    for decl in re.split(r';(?![^(]*\))', text):
        if ':' not in decl.strip(): continue
        prop, val = decl.split(':', 1)
        prop, val = prop.strip(), val.strip()
        key = prop if prop.startswith('--') else camel(prop)
        v = value(val, scope)[1:-1] if HOLE.search(val) else json.dumps(val, ensure_ascii=False)
        items.append(f'{json.dumps(key)}: {v}')
    return '{{' + ', '.join(items) + '}}'


def href(val):
    return '#' + val.split('#', 1)[1] if '.dc.html#' in val else ROUTES.get(val, val)


def attrs_jsx(node, scope, component):
    out = []
    for name, val in node.attrs:
        if name in ('component-from-global-scope', 'hint-placeholder-count', 'hint-placeholder-val'): continue
        key = RENAME.get(name)
        if key is None:
            if name.startswith(('aria-', 'data-')): key = name
            elif component or (':' not in name and '-' in name): key = camel(name)
            else: key = name
        if node.tag.lower() == 'input' and key == 'onInput': key = 'onChange'
        if val is None or (name in BOOL and val in ('', name)): out.append(key); continue
        if key == 'style': out.append(f'style={style(val, scope)}'); continue
        if key in ('href',) and not HOLE.search(val): val = href(val)
        if key == 'src' and '/_blob/' in val: out.append('src={logo}'); continue
        out.append(f'{key}={value(val, scope)}')
    return ' '.join(out)


def text_jsx(text, scope):
    parts, last = [], 0
    for h in HOLE.finditer(text):
        parts.append(esc(text[last:h.start()])); parts.append('{' + expr(h.group(1), scope) + '}'); last = h.end()
    parts.append(esc(text[last:]))
    return ''.join(parts)


def esc(s):
    return s.replace('{', "{'{'}").replace('}', "{'}'}").replace('>', '&gt;')


def jsx(node, scope, depth):
    pad = '  ' * depth
    if isinstance(node, str):
        if not node.strip(): return '' if '\n' in node or not node else pad + "{' '}"
        t = text_jsx(node, scope)
        # Keep one leading and trailing space where the template had whitespace next to text.
        lead = "{' '}" if node[0].isspace() and node.strip() else ''
        trail = "{' '}" if node[-1].isspace() and node.strip() else ''
        return pad + lead + t.strip() + trail
    tag = node.tag
    if tag == 'sc-for':
        a = dict(node.attrs)
        lst = HOLE.search(a['list']).group(1); var = a['as']
        inner = kids(node, scope | {var}, depth + 2)
        return f"{pad}{{({expr(lst, scope)} || []).map(({var}: any, {var}__i: number) => (\n{pad}  <Fragment key={{{var}__i}}>\n{inner}\n{pad}  </Fragment>\n{pad}))}}"
    if tag == 'sc-if':
        a = dict(node.attrs)
        cond = expr(HOLE.search(a['value']).group(1), scope)
        inner = kids(node, scope, depth + 2)
        return f"{pad}{{{cond} ? (\n{pad}  <>\n{inner}\n{pad}  </>\n{pad}) : null}}"
    component = tag == 'x-import'
    name = 'At.' + dict(node.attrs)['component-from-global-scope'].split('.', 1)[1] if component else tag
    attrs = attrs_jsx(node, scope, component)
    if tag in ('div', 'span', 'p') and any(k == 'contenteditable' for k, _ in node.attrs): attrs += ' suppressContentEditableWarning'
    open_ = f'<{name}{" " + attrs if attrs else ""}'
    if not node.children or tag.lower() in VOID:
        return f'{pad}{open_} />'
    inner = kids(node, scope, depth + 1)
    if not inner.strip(): return f'{pad}{open_} />'
    return f'{pad}{open_}>\n{inner}\n{pad}</{name}>'


def kids(node, scope, depth):
    return '\n'.join(x for x in (jsx(c, scope, depth) for c in node.children) if x)


def scope_css(css, cls):
    """Prefixes every selector with .<cls>, except selectors for body, html and :root."""
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out, i = [], 0
    for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', css):
        sel, body = m.group(1).strip(), m.group(2)
        if sel.startswith('@'): out.append(m.group(0)); continue
        parts = []
        for s in re.split(r',(?![^(]*\))', sel):
            s = s.strip()
            if re.match(r'^(body|html|:root)\b', s): parts.append(s)
            else: parts.append(f'.{cls} {s}')
        out.append(','.join(parts) + '{' + body + '}')
    return '\n'.join(out) + '\n'


def convert(src_path, out_dir):
    src = Path(src_path).read_text()
    name = Path(src_path).name.replace('.dc.html', '')
    cls = 'p-' + name.lower()
    title = re.search(r'<title>(.*?)</title>', src, re.S).group(1).strip()
    css = '\n'.join(re.findall(r'<helmet>\s*<style>(.*?)</style>\s*</helmet>', src, re.S))
    body = re.search(r'</helmet>(.*)</x-dc>', src, re.S).group(1)
    script = re.search(r'<script type="text/x-dc"[^>]*>(.*?)</script>', src, re.S).group(1)
    tree = parse(body)
    roots = [c for c in tree.children if not isinstance(c, str)]
    assert len(roots) == 1, name
    root = roots[0]
    for k, (a, v) in enumerate(root.attrs):
        if a == 'class': root.attrs[k] = ('class', cls + ' ' + v); break
    else: root.attrs.insert(0, ('class', cls))
    markup = jsx(root, set(), 2)
    fragment_used = 'Fragment' in markup
    for f, r in ROUTES.items(): script = script.replace("'" + f + "'", "'" + r + "'")
    uses_at = 'window.Atelier' in script
    script = script.replace('window.Atelier.', 'Atelier.')
    logic = (f'// The logic of the "{title}" screen, as in the Atelier app template ({name}.dc.html).\n'
             + ("import React from 'react';\n" if re.search(r'\bReact\.', script) else '')
             + ("import * as Atelier from '../components/atelier';\n" if uses_at else '')
             + "import { DCLogic } from '../dc/runtime';\n" + script.strip() + '\n\nexport default Component;\n')
    tsx = (f'// The "{title}" screen. Markup from {name}.dc.html in the Atelier app template, one to one.\n'
           + (f"import {{ Fragment }} from 'react';\n" if fragment_used else '')
           + "import * as At from '../components/atelier';\n"
           + "import { useDC } from '../dc/runtime';\n"
           + ("import logo from '../brand/logo.svg';\n" if '{logo}' in markup else '')
           + f"import Logic from './{name}.logic.js';\n"
           + f"import './{name}.css';\n\n"
           + f'export function {name}Page() {{\n  const v: any = useDC(Logic);\n  return (\n{markup}\n  );\n}}\n')
    out = Path(out_dir)
    (out / f'{name}.tsx').write_text(tsx)
    (out / f'{name}.logic.js').write_text(logic)
    (out / f'{name}.css').write_text(f'/* Styles of {name}.dc.html, scoped to this screen. */\n' + scope_css(css, cls))
    return title


if __name__ == '__main__':
    for p in sys.argv[2:]:
        print(Path(p).name, '->', convert(p, sys.argv[1]))
