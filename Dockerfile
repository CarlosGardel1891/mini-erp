# ---------- 1. Angular build ----------
FROM node:22-alpine AS frontend
WORKDIR /src
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npx ng build --configuration production

# ---------- 2. .NET build & publish ----------
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS backend
WORKDIR /src
COPY backend/MiniErp.sln ./
COPY backend/src/MiniErp.Core/*.csproj src/MiniErp.Core/
COPY backend/src/MiniErp.Infrastructure/*.csproj src/MiniErp.Infrastructure/
COPY backend/src/MiniErp.Api/*.csproj src/MiniErp.Api/
RUN dotnet restore src/MiniErp.Api/MiniErp.Api.csproj
COPY backend/src/ src/
RUN dotnet publish src/MiniErp.Api/MiniErp.Api.csproj -c Release -o /app --no-restore

# ---------- 3. Runtime ----------
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
COPY --from=backend /app ./
COPY --from=frontend /src/dist/frontend/browser ./wwwroot
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
USER app
ENTRYPOINT ["dotnet", "MiniErp.Api.dll"]
