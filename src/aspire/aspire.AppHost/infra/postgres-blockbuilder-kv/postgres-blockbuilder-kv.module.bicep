@description('The location for the resource(s) to be deployed.')
param location string = resourceGroup().location

resource postgres_blockbuilder_kv 'Microsoft.KeyVault/vaults@2024-11-01' = {
  name: take('postgresblockbuilderkv-${uniqueString(resourceGroup().id)}', 24)
  location: location
  properties: {
    tenantId: tenant().tenantId
    sku: {
      family: 'A'
      name: 'standard'
    }
    enableRbacAuthorization: true
  }
  tags: {
    'aspire-resource-name': 'postgres-blockbuilder-kv'
  }
}

output vaultUri string = postgres_blockbuilder_kv.properties.vaultUri

output name string = postgres_blockbuilder_kv.name