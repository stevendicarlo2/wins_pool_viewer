# Verification Guidance

Verification passes only when all of these commands succeed:

```sh
npm test
npm run build
```

Also confirm that the requested behavior is covered and that generated schedule
data changed only when intended. Report command failures directly; do not hide
or ignore them.
