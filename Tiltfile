load('ext://dotenv', 'dotenv')

dotenv(fn='.env')

docker_compose('./deploy/docker-compose.yml')

docker_build('blockbuilder-web-api', '.',
  ignore=[ ],
  dockerfile='./deploy/webapi/Dockerfile'
)

dc_resource('web-api', labels=["block-builder"])
dc_resource('postgres-db', labels=["block-builder"])
