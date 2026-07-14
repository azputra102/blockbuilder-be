#!/bin/bash

set -u

RESOURCE_ID=$(az containerapp show --name $CONTAINER_APP_NAME --resource-group $RESOURCE_GROUP --query "id" --output tsv)
echo $RESOURCE_ID

SCOPE="${RESOURCE_ID#/}"
echo "$SCOPE"

MSYS_NO_PATHCONV=1 az containerapp auth microsoft update \
	--ids $RESOURCE_ID \
	--client-id $CLIENT_ID \
	--client-secret $CLIENT_SECRET \
	--tenant-id $TENANT_ID \
	--yes

MSYS_NO_PATHCONV=1 az containerapp auth update \
	--ids $RESOURCE_ID \
	--enabled true \
	--redirect-provider azureactivedirectory \
	--unauthenticated-client-action "RedirectToLoginPage"

REVISION_NAME=$(az containerapp show --name $CONTAINER_APP_NAME --resource-group $RESOURCE_GROUP --query "properties.latestRevisionName" --output tsv)

echo "Restarting Revision: $REVISION_NAME (Latest)"

az containerapp revision restart --resource-group $RESOURCE_GROUP --name $CONTAINER_APP_NAME --revision $REVISION_NAME

APP_URL=$(az containerapp show --name $CONTAINER_APP_NAME --resource-group $RESOURCE_GROUP --query "properties.configuration.ingress.fqdn" --output tsv)

REDIRECT_URL="https://$APP_URL/.auth/login/aad/callback"

echo "Adding $REDIRECT_URL to App Registration"

EXISTING_REDIRECT_URLS=$(az ad app show --id $CLIENT_ID --query "[web.redirectUris]" --output tsv)
echo $EXISTING_REDIRECT_URLS

# Check if the new URI is already in the list
if [[ $EXISTING_REDIRECT_URLS == *$REDIRECT_URL* ]]; then
    echo "The URI $REDIRECT_URL is already in the list"
else
    echo "Adding the URI $REDIRECT_URL to the list"
    az ad app update --id $CLIENT_ID --web-redirect-uris $EXISTING_REDIRECT_URLS $REDIRECT_URL
fi
