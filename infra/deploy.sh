#!/usr/bin/env bash
# One-time Azure setup for Mini ERP. Run it yourself from a machine with the Azure CLI.
#  1. Creates the resource group and deploys main.bicep (App Service + Azure SQL).
#  2. Creates an Entra ID app with a federated credential so GitHub Actions can
#     deploy without stored passwords (OIDC), limited to this one web app.
#  3. Prints the GitHub secrets/variable to configure.
#
# Requirements: Azure CLI (`az login` done), openssl, python3.
# Usage: ./infra/deploy.sh [resource-group] [location] [github-owner/repo]
#   DATABASE_PROVIDER=Sqlite ./infra/deploy.sh ...   # no Azure SQL (e.g. Azure for Students Starter)
set -euo pipefail

RG="${1:-rg-mini-erp}"
LOCATION="${2:-brazilsouth}"
REPO="${3:-CarlosGardel1891/mini-erp}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

SUBSCRIPTION_ID="$(az account show --query id -o tsv)"
TENANT_ID="$(az account show --query tenantId -o tsv)"
echo "Subscription: $(az account show --query name -o tsv) ($SUBSCRIPTION_ID)"

# New subscriptions often don't have these providers registered yet.
az provider register --namespace Microsoft.Web --wait
if [[ "${DATABASE_PROVIDER:-AzureSql}" == AzureSql ]]; then
  az provider register --namespace Microsoft.Sql --wait
fi

echo "==> Resource group $RG in $LOCATION"
az group create --name "$RG" --location "$LOCATION" --output none

# Generated secrets. The SQL password needs upper, lower, digit and symbol.
export SQL_ADMIN_PASSWORD="${SQL_ADMIN_PASSWORD:-Me$(openssl rand -hex 12)!}"
export JWT_KEY="${JWT_KEY:-$(openssl rand -base64 48)}"
export DATABASE_PROVIDER="${DATABASE_PROVIDER:-AzureSql}"
echo "Database: $DATABASE_PROVIDER"

echo "==> Deploying infrastructure (takes a few minutes)"
OUTPUTS="$(az deployment group create \
  --resource-group "$RG" \
  --name mini-erp \
  --parameters "$SCRIPT_DIR/main.bicepparam" \
  --query properties.outputs -o json)"

WEBAPP_NAME="$(echo "$OUTPUTS" | python3 -c 'import sys,json;print(json.load(sys.stdin)["webAppName"]["value"])')"
URL="$(echo "$OUTPUTS" | python3 -c 'import sys,json;print(json.load(sys.stdin)["url"]["value"])')"

echo "==> GitHub Actions identity (OIDC)"
APP_NAME="github-mini-erp-deploy"
CLIENT_ID="$(az ad app list --display-name "$APP_NAME" --query '[0].appId' -o tsv)"
if [[ -z "$CLIENT_ID" ]]; then
  CLIENT_ID="$(az ad app create --display-name "$APP_NAME" --query appId -o tsv)"
  az ad sp create --id "$CLIENT_ID" --output none
fi

if ! az ad app federated-credential list --id "$CLIENT_ID" --query "[?name=='github-main'].name" -o tsv | grep -q .; then
  az ad app federated-credential create --id "$CLIENT_ID" --parameters "{
    \"name\": \"github-main\",
    \"issuer\": \"https://token.actions.githubusercontent.com\",
    \"subject\": \"repo:${REPO}:environment:production\",
    \"audiences\": [\"api://AzureADTokenExchange\"]
  }" --output none
fi

# Least privilege: the pipeline can only deploy to this web app.
WEBAPP_ID="$(az webapp show -g "$RG" -n "$WEBAPP_NAME" --query id -o tsv)"
az role assignment create --assignee "$CLIENT_ID" --role "Website Contributor" --scope "$WEBAPP_ID" --output none || true

cat <<MSG

Done. App URL: $URL  (first request after idle can take ~1 min: free tiers sleep)

Add these in GitHub > $REPO > Settings > Secrets and variables > Actions:
  Secret   AZURE_CLIENT_ID       = $CLIENT_ID
  Secret   AZURE_TENANT_ID       = $TENANT_ID
  Secret   AZURE_SUBSCRIPTION_ID = $SUBSCRIPTION_ID
  Variable AZURE_WEBAPP_NAME     = $WEBAPP_NAME

Then run the "Deploy to Azure" workflow (Actions tab) or push to main.
MSG
