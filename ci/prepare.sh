#!/bin/bash 

cd ./sdk
npm ci
npm run generate
npm run build
cd ..
zip -r blockbuilder-sdk.zip ./sdk/dist