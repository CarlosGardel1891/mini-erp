// Mini ERP: Azure App Service (Linux, .NET 8) + Azure SQL Database.
// Defaults target the cheapest options: App Service F1 (free) and the Azure SQL free offer.
targetScope = 'resourceGroup'

@description('Azure region for all resources.')
param location string = resourceGroup().location

@description('Base name; must be globally unique because it becomes <name>.azurewebsites.net.')
@minLength(3)
@maxLength(40)
param appName string = 'minierp-${uniqueString(resourceGroup().id)}'

@description('App Service plan SKU. F1 is free (no always-on, 60 CPU min/day); B1 is ~USD 13/month.')
@allowed([ 'F1', 'B1', 'B2', 'S1' ])
param appServiceSku string = 'F1'

@description('AzureSql: Azure SQL Database (free offer). Sqlite: database file on the App Service persistent /home share, for subscriptions without Azure SQL (e.g. Azure for Students Starter).')
@allowed([ 'AzureSql', 'Sqlite' ])
param databaseProvider string = 'AzureSql'

var useAzureSql = databaseProvider == 'AzureSql'

@description('SQL Server administrator login.')
param sqlAdminLogin string = 'minierpadmin'

@secure()
@description('SQL Server administrator password (ignored for Sqlite).')
param sqlAdminPassword string = ''

@secure()
@description('JWT signing key (at least 32 characters).')
@minLength(32)
param jwtKey string

@description('Use the Azure SQL free offer (100k vCore-seconds + 32 GB per month, one database per subscription).')
param useSqlFreeLimit bool = true

@description('Seed demo users (admin/vendedor/deposito@demo.uy) and a sample catalog.')
param seedDemoData bool = true

var tags = { app: 'mini-erp' }

// ---------- Azure SQL ----------
resource sqlServer 'Microsoft.Sql/servers@2023-08-01-preview' = if (useAzureSql) {
  name: '${appName}-sql'
  location: location
  tags: tags
  properties: {
    administratorLogin: sqlAdminLogin
    administratorLoginPassword: sqlAdminPassword
    minimalTlsVersion: '1.2'
    publicNetworkAccess: 'Enabled'
  }
}

// The special 0.0.0.0 rule lets Azure services (App Service) reach the server.
resource allowAzure 'Microsoft.Sql/servers/firewallRules@2023-08-01-preview' = if (useAzureSql) {
  parent: sqlServer
  name: 'AllowAzureServices'
  properties: {
    startIpAddress: '0.0.0.0'
    endIpAddress: '0.0.0.0'
  }
}

resource sqlDb 'Microsoft.Sql/servers/databases@2023-08-01-preview' = if (useAzureSql) {
  parent: sqlServer
  name: 'MiniErp'
  location: location
  tags: tags
  sku: {
    name: 'GP_S_Gen5'
    tier: 'GeneralPurpose'
    family: 'Gen5'
    capacity: 2
  }
  properties: {
    autoPauseDelay: 60
    minCapacity: json('0.5')
    maxSizeBytes: 34359738368 // 32 GB, the free offer limit
    useFreeLimit: useSqlFreeLimit
    freeLimitExhaustionBehavior: useSqlFreeLimit ? 'AutoPause' : null
    requestedBackupStorageRedundancy: 'Local'
  }
}

// ---------- App Service ----------
resource plan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: '${appName}-plan'
  location: location
  tags: tags
  kind: 'linux'
  sku: {
    name: appServiceSku
  }
  properties: {
    reserved: true // required for Linux
  }
}

var connectionString = useAzureSql
  ? 'Server=tcp:${sqlServer.properties.fullyQualifiedDomainName},1433;Initial Catalog=MiniErp;User ID=${sqlAdminLogin};Password=${sqlAdminPassword};Encrypt=True;TrustServerCertificate=False;Connection Timeout=60;'
  : 'Data Source=/home/minierp.db' // /home is persistent storage on App Service Linux

resource web 'Microsoft.Web/sites@2023-12-01' = {
  name: appName
  location: location
  tags: tags
  kind: 'app,linux'
  properties: {
    serverFarmId: plan.id
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'DOTNETCORE|8.0'
      appCommandLine: 'dotnet MiniErp.Api.dll'
      alwaysOn: appServiceSku != 'F1'
      ftpsState: 'Disabled'
      minTlsVersion: '1.2'
      http20Enabled: true
      healthCheckPath: '/health'
      appSettings: [
        { name: 'ASPNETCORE_ENVIRONMENT', value: 'Production' }
        { name: 'Database__Provider', value: useAzureSql ? 'SqlServer' : 'Sqlite' }
        { name: 'ConnectionStrings__Default', value: connectionString }
        { name: 'Jwt__Key', value: jwtKey }
        { name: 'Seed__DemoData', value: string(seedDemoData) }
        { name: 'Swagger__Enabled', value: 'true' }
      ]
    }
  }
}

output webAppName string = web.name
output url string = 'https://${web.properties.defaultHostName}'
output sqlServerFqdn string = useAzureSql ? sqlServer.properties.fullyQualifiedDomainName : ''
