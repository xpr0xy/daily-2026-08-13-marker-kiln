# Marker Kiln

A local browser utility for podcast and video editors. It turns timestamped chapter notes into validated FCPXML chapter markers for Final Cut Pro.

## Run

```bash
npm test
npm run build
python3 -m http.server 4173 -d docs
```

## Validate an export

```bash
npm run validate -- marker-kiln-chapters.fcpxml
```
