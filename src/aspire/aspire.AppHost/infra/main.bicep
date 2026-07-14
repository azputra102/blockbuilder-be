targetScope = 'subscription'

@minLength(1)
@maxLength(64)
@description('Name of the environment that can be used as part of naming resource convention, the name of the resource group for your application will use this name, prefixed with rg-')
param environmentName string

@minLength(1)
@maxLength(64)
@description('Name of the resource group')
param resource_group string

@minLength(1)
@description('The location used for all deployed resources')
param location string

@description('Id of the user or app to assign application roles')
param principalId string = ''

@secure()
param npm_token string
@secure()
param postgres_pass string
@secure()
param postgres_user string

var tags = {
  'azd-env-name': environmentName
}

resource rg 'Microsoft.Resources/resourceGroups@2022-09-01' = {
  name: resource_group
  location: location
  tags: tags
}
module resources 'resources.bicep' = {
  scope: rg
  name: 'resources'
  params: {
    location: location
    tags: tags
    principalId: principalId
  }
}

module postgres_blockbuilder 'postgres-blockbuilder/postgres-blockbuilder.module.bicep' = {
  name: 'postgres-blockbuilder'
  scope: rg
  params: {
    administratorLogin: postgres_user
    administratorLoginPassword: postgres_pass
    location: location
    postgres_blockbuilder_kv_outputs_name: postgres_blockbuilder_kv.outputs.name
  }
}
module postgres_blockbuilder_kv 'postgres-blockbuilder-kv/postgres-blockbuilder-kv.module.bicep' = {
  name: 'postgres-blockbuilder-kv'
  scope: rg
  params: {
    location: location
  }
}
module postgres_blockbuilder_kv_roles 'postgres-blockbuilder-kv-roles/postgres-blockbuilder-kv-roles.module.bicep' = {
  name: 'postgres-blockbuilder-kv-roles'
  scope: rg
  params: {
    location: location
    postgres_blockbuilder_kv_outputs_name: postgres_blockbuilder_kv.outputs.name
    principalId: resources.outputs.MANAGED_IDENTITY_PRINCIPAL_ID
    principalType: 'ServicePrincipal'
  }
}

output MANAGED_IDENTITY_CLIENT_ID string = resources.outputs.MANAGED_IDENTITY_CLIENT_ID
output MANAGED_IDENTITY_NAME string = resources.outputs.MANAGED_IDENTITY_NAME
output AZURE_LOG_ANALYTICS_WORKSPACE_NAME string = resources.outputs.AZURE_LOG_ANALYTICS_WORKSPACE_NAME
output AZURE_CONTAINER_REGISTRY_ENDPOINT string = resources.outputs.AZURE_CONTAINER_REGISTRY_ENDPOINT
output AZURE_CONTAINER_REGISTRY_MANAGED_IDENTITY_ID string = resources.outputs.AZURE_CONTAINER_REGISTRY_MANAGED_IDENTITY_ID
output AZURE_CONTAINER_REGISTRY_NAME string = resources.outputs.AZURE_CONTAINER_REGISTRY_NAME
output AZURE_CONTAINER_APPS_ENVIRONMENT_NAME string = resources.outputs.AZURE_CONTAINER_APPS_ENVIRONMENT_NAME
output AZURE_CONTAINER_APPS_ENVIRONMENT_ID string = resources.outputs.AZURE_CONTAINER_APPS_ENVIRONMENT_ID
output AZURE_CONTAINER_APPS_ENVIRONMENT_DEFAULT_DOMAIN string = resources.outputs.AZURE_CONTAINER_APPS_ENVIRONMENT_DEFAULT_DOMAIN
output POSTGRES_BLOCKBUILDER_KV_VAULTURI string = postgres_blockbuilder_kv.outputs.vaultUri
output POSTGRES_BLOCKBUILDER_HOSTNAME string = postgres_blockbuilder.outputs.hostName
