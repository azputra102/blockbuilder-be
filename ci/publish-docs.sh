#!/bin/bash 

# This script uses Azure Service Principal to authenticate with blob storage
# The service principal requires the role of [Storage Blob Data Owner] on the storage container resource
# The following ENV VARS need to be set before running this script
# AZURE_CLIENT_ID
# AZURE_TENANT_ID
# AZURE_CLIENT_SECRET

set -u

echo "Publishing Backstage Techdocs for entity: $BACKSTAGE_ENTITY"
echo "With storage account: $STORAGE_ACCOUNT_NAME"
echo "To storage container: $STORAGE_CONTAINER_NAME"

mkdir ./temp-docs

cp ./mkdocs.techdocs.yml ./temp-docs/mkdocs.techdocs.yml
cp -r ./docs ./temp-docs/docs

techdocs-cli generate \
    --source-dir ./temp-docs \
    --output-dir ./site \
    --no-docker \
    --verbose

techdocs-cli publish \
    --publisher-type azureBlobStorage \
    --azureAccountName $STORAGE_ACCOUNT_NAME \
    --storage-name $STORAGE_CONTAINER_NAME \
    --entity $BACKSTAGE_ENTITY

rm -rf ./temp-docs
