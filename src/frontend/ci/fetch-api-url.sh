#!/bin/bash

set -u

# Define source variables (replace placeholders with your actual names)
RESOURCE_GROUP="rg-staging"
CONTAINER_APP_NAME="blockbuilder-api"

# Execute the command and store the FQDN in an environment variable
APP_FQDN=$(az containerapp show \
    --resource-group "$RESOURCE_GROUP" \
    --name "$CONTAINER_APP_NAME" \
    --query "properties.configuration.ingress.fqdn" \
    --output tsv)

if [[ -z "$APP_FQDN" ]]; then
  echo "Error: APP_FQDN is empty."
  exit 1
fi

# Optional: Verify the variable content
echo "The FQDN is: $APP_FQDN"

# To use the full HTTPS URL:
export APP_URL="https://$APP_FQDN"
echo "The full URL is: $APP_URL"

