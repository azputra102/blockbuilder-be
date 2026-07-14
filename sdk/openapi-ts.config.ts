import { defineConfig } from "@hey-api/openapi-ts";

const input = process.env.OPEN_API_FILE;
const output = process.env.SDK_OUTPUT;

export default defineConfig({
    input: `${input}`,
    output: {
        format: 'prettier',
        lint: 'eslint',
        path: `${output}`,
    },
    plugins: [
        '@hey-api/client-axios',
        '@hey-api/schemas',
        {
            dates: true,
            name: '@hey-api/transformers',
        },
        {
            enums: 'javascript',
            name: '@hey-api/typescript',
        },
        {
            asClass: true,
            name: '@hey-api/sdk',
        }
    ],
});
