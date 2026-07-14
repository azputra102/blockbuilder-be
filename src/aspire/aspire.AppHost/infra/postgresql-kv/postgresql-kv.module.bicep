@description('The location for the resource(s) to be deployed.')
param location string = resourceGroup().location

@description('The (globally) unique name of the Key Vault.')
param postgres_kv_name string

resource postgresql_kv 'Microsoft.KeyVault/vaults@2024-11-01' = {
  name: postgres_kv_name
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
    'aspire-resource-name': 'postgresql-kv'
  }
}

output vaultUri string = postgresql_kv.properties.vaultUri

output name string = postgresql_kv.name
