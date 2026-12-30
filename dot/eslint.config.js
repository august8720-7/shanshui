import globals from 'globals'
export default [
 {files:['src/**/*.js','tests/*.mjs','scripts/*.mjs','pipeline/*.mjs'],languageOptions:{globals:{...globals.node,...globals.browser}},rules:{'no-undef':'error','no-unreachable':'error','no-dupe-keys':'error','no-func-assign':'error','no-duplicate-imports':'error','no-self-assign':'error','no-constant-binary-expression':'error','no-unsafe-finally':'error','no-redeclare':'error','no-fallthrough':'error','valid-typeof':'error'}}
]
