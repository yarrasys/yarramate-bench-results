## YarraMate architecture

This repository declares its architecture as canonical, versioned
YarraMate documents in `.yarramate/`. When prose documentation and the
model disagree, the model is authoritative.

- Orient first: `yarramate status .yarramate/workspace.yaml --json`
- Validate changes: `yarramate check .yarramate/workspace.yaml --json`
- Bounded task context: `yarramate context <projection.yaml> .yarramate/workspace.yaml`

Author native documents only; never edit generated output.
