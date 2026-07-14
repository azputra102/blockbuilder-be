use blockbuilder::{configuration::get_configuration, startup::Application, telemetry::init_otel};

#[tokio::main]
async fn main() -> Result<(), anyhow::Error> {
    // Roll otel errors up to here and log them in aggregate
    // Hold providers to keep them alive until shutdown
    let otel_providers = match init_otel() {
        Ok(providers) => {
            log::info!("Successfully configured OTel");
            Some(providers)
        }
        Err(err) => {
            log::warn!(
                "Couldn't start OTel! Defaulting to stdout without telemetry: {0}",
                err
            );
            None
        }
    };

    // Panic if we can't read configuration
    let configuration = get_configuration().expect("Failed to read configuration.");
    let application = Application::build(configuration).await?;

    application.run_until_stopped().await?;

    // Explicitly shutdown OpenTelemetry providers before exiting
    if let Some((tracer_provider, meter_provider, logger_provider)) = otel_providers {
        log::info!("Shutting down OpenTelemetry providers");

        if let Err(err) = tracer_provider.shutdown() {
            log::warn!("Error shutting down tracer provider: {:?}", err);
        }

        if let Err(err) = meter_provider.shutdown() {
            log::warn!("Error shutting down meter provider: {:?}", err);
        }

        if let Some(logger_provider) = logger_provider {
            if let Err(err) = logger_provider.shutdown() {
                log::warn!("Error shutting down logger provider: {:?}", err);
            }
        }
    }

    Ok(())
}
