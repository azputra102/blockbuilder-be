@description('The location for the resource(s) to be deployed.')
param location string = resourceGroup().location

param postgresql_kv_outputs_name string

param principalType string

param principalId string

resource postgresql_kv 'Microsoft.KeyVault/vaults@2024-11-01' existing = {
  name: postgresql_kv_outputs_name
}

resource postgresql_kv_KeyVaultSecretsUser 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(postgresql_kv.id, principalId, subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '4633458b-17de-408a-b874-0445c86b69e6'))
  properties: {
    principalId: principalId
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '4633458b-17de-408a-b874-0445c86b69e6')
    principalType: principalType
  }
  scope: postgresql_kv
}