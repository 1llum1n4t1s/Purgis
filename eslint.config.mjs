import js from "@eslint/js";
import globals from "globals";
import json from "@eslint/json";

import { includeIgnoreFile } from "@eslint/compat";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const gitignorePath = path.resolve(__dirname, ".gitignore");

export default [ includeIgnoreFile(gitignorePath), {
    files: ["**/*.js", "**/*.mjs"],
    ...js.configs.recommended,
}, {
    files: ["**/*.js", "**/*.mjs"],
    languageOptions: {
        globals: {
            ...globals.browser,
            vAPI: "readonly",
        },
        sourceType: "module",
    },
    rules: {
        eqeqeq: ["warn", "always"],
        indent: ["error", 4, {
            ignoredNodes: [
                "Program > BlockStatement",
                "Program > ExpressionStatement > CallExpression > ArrowFunctionExpression > BlockStatement",
                "Program > ExpressionStatement > CallExpression > FunctionExpression > BlockStatement",
                "Program > IfStatement > BlockStatement",
                "Program > VariableDeclaration > VariableDeclarator > CallExpression > ArrowFunctionExpression > BlockStatement",
                "CallExpression > MemberExpression",
                "ArrayExpression > *",
                "ObjectExpression > *",
            ],
        }],
        "no-control-regex": "off",
        "no-empty": "off",
        "sort-imports": "error",
        "strict": "error",
        "semi": ["error", "always"],
        "no-extra-semi": "error",
        // ESLint 10 の推奨設定で加わった規則。上流のコードに多数あり、直すと取り込みにくくなる。
        "no-useless-assignment": "off",
    },
}, {
    // Purgis: MV2 版と MV3 版で共有する UI 部品。拡張機能 API とメッセージ送信は
    // 各版の入口 JS に任せ、ここからは使わせない。
    files: ["src/js/shared/**/*.js"],
    languageOptions: {
        globals: {
            ...globals.browser,
            vAPI: "off",
        },
    },
    rules: {
        "no-restricted-imports": ["error", {
            patterns: [{
                group: ["**/ext.js", "**/ext-*.js", "**/vapi*.js", "**/messaging.js"],
                message: "共有 UI 部品から拡張機能 API・メッセージ送信を使わないでください。",
            }],
        }],
    },
}, {
    // Purgis: ビルド時に埋め込む断片。定義は埋め込み先が使い、必要な値も埋め込み先が持つ。
    files: ["src/partials/**/*.js"],
    languageOptions: { sourceType: "script" },
    rules: {
        "no-undef": "off",
        "no-unused-vars": ["error", { vars: "local" }],
        "strict": "off",
    },
}, {
    files: ["**/*.json"],
    ignores: ["package-lock.json"],
    language: "json/json",
    ...json.configs.recommended,
} ];
