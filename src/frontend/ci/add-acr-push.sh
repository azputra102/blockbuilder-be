#!/bin/bash

ACR_REGISTRY_ID=$(az acr show --name $ACR_NAME --query "id" --output tsv)
echo $ACR_REGISTRY_ID

VAR_NO_SLASH="${ACR_REGISTRY_ID#/}"
echo "$VAR_NO_SLASH"

az role assignment create --assignee $SERVICE_PRINCIPAL_ID --scope $VAR_NO_SLASH --role AcrPush
