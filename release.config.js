module.exports = {
    tagFormat: 'v${version}',
    branches: ['main'],
    plugins: [
        ['@semantic-release/commit-analyzer', {
            preset: 'angular',
            releaseRules: [
                { "type": "spec", "release": "patch" }
            ]
        }],
        '@semantic-release/release-notes-generator',
        ['@semantic-release/npm', {
            npmPublish: false,
            pkgRoot: './sdk'
        }],
        ['@semantic-release/github',
            {
                'assets': [
                    {
                        path: 'blockbuilder-sdk.zip',
                        name: 'blockbuilder-sdk-${nextRelease.gitTag}.zip',
                        label: 'Typescript SDK (${nextRelease.gitTag})'
                    }
                ]
            }],
        ['@semantic-release/exec', {
            'prepareCmd': './ci/prepare.sh',
            'publishCmd': 'cd ./sdk && npm publish'
        }]
    ]
}
