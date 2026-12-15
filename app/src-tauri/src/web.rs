/// Hosts the site analysis may ask for data: PDOK (addresses, BAG, Kadaster, BGT, CBS), the 3D BAG and Open-Meteo.
/// The request runs here and not in the web view, so the services need no CORS.
const WEB_HOSTS: [&str; 3] = ["api.pdok.nl", "api.3dbag.nl", "archive-api.open-meteo.com"];

fn web_client() -> Result<reqwest::Client, String> {
    // reqwest comes without a crypto provider (as in the updater); ring is installed once.
    if rustls::crypto::CryptoProvider::get_default().is_none() {
        let _ = rustls::crypto::ring::default_provider().install_default();
    }
    reqwest::Client::builder()
        .user_agent(concat!("AssetManager/", env!("CARGO_PKG_VERSION")))
        .timeout(std::time::Duration::from_secs(120))
        .build()
        .map_err(|e| e.to_string())
}

fn allowed_url(url: &str) -> Result<url::Url, String> {
    let parsed = url::Url::parse(url).map_err(|_| "Ongeldig webadres".to_string())?;
    if parsed.scheme() != "https" || !parsed.host_str().is_some_and(|h| WEB_HOSTS.contains(&h)) {
        return Err("Deze dienst is niet toegestaan".into());
    }
    Ok(parsed)
}

/// GET, or POST when a body is given, to one of WEB_HOSTS. Returns the answer as text, at most 50 MB.
#[tauri::command]
pub async fn web_request(url: String, body: Option<String>, content_type: Option<String>, accept: Option<String>) -> Result<String, String> {
    let parsed = allowed_url(&url)?;
    let client = web_client()?;
    let mut request = match body {
        Some(body) => client.post(parsed).body(body),
        None => client.get(parsed),
    };
    if let Some(kind) = content_type { request = request.header("Content-Type", kind) }
    if let Some(kind) = accept { request = request.header("Accept", kind) }
    let response = request.send().await.map_err(|e| {
        if e.is_timeout() { "De dienst antwoordt niet binnen twee minuten".to_string() } else { format!("Geen verbinding met de dienst: {e}") }
    })?;
    let status = response.status();
    let bytes = response.bytes().await.map_err(|e| e.to_string())?;
    if bytes.len() > 50 * 1024 * 1024 { return Err("Het antwoord van de dienst is te groot".into()) }
    let text = String::from_utf8_lossy(&bytes).into_owned();
    if !status.is_success() {
        return Err(format!("De dienst gaf foutcode {}: {}", status.as_u16(), text.chars().take(300).collect::<String>()));
    }
    Ok(text)
}

#[cfg(test)]
mod tests {
    #[test]
    fn refuses_other_hosts() {
        assert!(super::allowed_url("https://example.com/").is_err());
        assert!(super::allowed_url("http://api.pdok.nl/").is_err());
        assert!(super::allowed_url("https://api.pdok.nl.example.com/").is_err());
        assert!(super::allowed_url("https://api.3dbag.nl/collections").is_ok());
    }
    #[test]
    fn client_builds() { super::web_client().unwrap(); }
}
