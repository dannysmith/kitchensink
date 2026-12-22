//! The HTTP client atrium makes its requests with: the reqwest the updater already
//! brings, on rustls. atrium's own is another reqwest, on the system's TLS.

use std::error::Error;

use atrium_xrpc::HttpClient;

pub type BoxError = Box<dyn Error + Send + Sync + 'static>;

/// Cheap to clone: every clone shares one pool of connections.
#[derive(Clone)]
pub struct Http(pub reqwest::Client);

impl Http {
    pub fn new() -> Self {
        // reqwest's rustls needs a crypto provider. The updater installs `ring` the same
        // way, and the other one, aws-lc, needs a C toolchain to build on every platform
        if rustls::crypto::CryptoProvider::get_default().is_none() {
            #[expect(deprecated, reason = "aws-lc, its replacement, needs a C toolchain")]
            let _ = rustls::crypto::ring::default_provider().install_default();
        }
        Self(reqwest::Client::new())
    }
}

impl HttpClient for Http {
    async fn send_http(
        &self,
        request: http::Request<Vec<u8>>,
    ) -> Result<http::Response<Vec<u8>>, BoxError> {
        let response = self.0.execute(request.try_into()?).await?;
        let mut answer = http::Response::builder().status(response.status());
        for (name, value) in response.headers() {
            answer = answer.header(name, value);
        }
        Ok(answer.body(response.bytes().await?.to_vec())?)
    }
}
