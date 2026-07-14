module.exports = {
  // Run linting on all staged TypeScript and JavaScript files
  "*.{ts,tsx,js,jsx}": [
    "eslint --fix",
    "prettier --write"
  ],
  // Run prettier on other file types
  "*.{json,md,yml,yaml}": [
    "prettier --write"
  ]
}
