#!/bin/bash

set -u

IMAGE_VERSION=0.1.0
APP_IMAGE="acrmos.azurecr.io/blockbuilder-frontend:$IMAGE_VERSION"
DOCS_IMAGE="acrmos.azurecr.io/blockbuilder-frontend-docs:$IMAGE_VERSION"

# Build App
docker build -f ./deploy/Dockerfile -t $APP_IMAGE .

# Build Docs
docker build -f ./deploy/docs/Dockerfile -t $DOCS_IMAGE .

docker push $APP_IMAGE
docker push $DOCS_IMAGE