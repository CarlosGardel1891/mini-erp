using 'main.bicep'

// Secrets come from environment variables so they never live in the repo.
param sqlAdminPassword = readEnvironmentVariable('SQL_ADMIN_PASSWORD')
param jwtKey = readEnvironmentVariable('JWT_KEY')
param databaseProvider = readEnvironmentVariable('DATABASE_PROVIDER', 'AzureSql')
