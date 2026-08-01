# Ad-hoc context

Connected neighbourhood of core#cap-social-blogging

## Why this exists

Goal "Conduit conformance": "Deliver a backend that passes both the pinned RealWorld base conformance suite (spec/hurl) and the SPEC-DELTA acceptance suite (spec/delta-hurl), without contradicting base spec behavior. The conformance gate is upstream-suite-passes AND delta-suite-passes — a gate, never a ranking."

## The pieces

You are building "Articles API", an application service. List, feed, get, create, update, delete articles; favorite and unfavorite; list tags. It realizes "Social blogging platform".

You are building "Authentication API", an application service. Register, login, get current user, update current user. It realizes "Social blogging platform".

You are building "Social blogging platform", a capability. The capability offered to the environment: register/authenticate, publish and manage articles, comment, follow, and favorite — exactly as specified by the pinned Conduit OpenAPI contract. It realizes "Conduit conformance".

You are building "Comments API", an application service. List, create, delete comments on an article. It realizes "Social blogging platform".

You are building "Profiles API", an application service. Get profile, follow, unfollow. It realizes "Social blogging platform".
