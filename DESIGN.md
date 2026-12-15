# Design

The app follows the Atelier app template in Claude Design one to one. The template is the source of the design: a change to the look starts there, and comes into the app with `app/scripts/dc2tsx.py`.

## Stylesheets

`app/src/design/atelier.css` is the template's own stylesheet: the Atelier tokens (one black, two whites), the type styles (display, title, heading, body, label, caption, micro, numeric) and the layout grid shared by every screen (sidebar 224 px, page head 100 px, toolbar 48 px, inset 24 px, gutter 48 px, frame 8 px). `app/src/design/components.css` is the design system's component stylesheet, with the BDO Grotesk and Geist Mono fonts from `app/src/fonts`. Each screen adds its own stylesheet, `app/src/pages/<Name>.css`, scoped under the class `.p-<name>` on the screen's root, so screens cannot change each other.

## Colour

Ink `#161615` on white, with grey surfaces `#f3f2ee` for tiles, toolbars and the map stage. Orange `#d5593e` appears only as a marking in drawings and maps (plan boundary, sun path). The map themes in the site analysis use their own data colours for use, building year and height; they are data, not interface colours.

## Components

Button, IconButton, Icon, Input, Field, Select, Checkbox, Toggle, Tag, Tabs, SectionLabel, SpecTable, LineItems, Swatch, ObjectCard, SideNav, PageHeader, CtaPanel and Dialog, in `app/src/components/atelier.tsx`, render the same markup and classes as the design system's bundle.
