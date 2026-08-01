# Ad-hoc context

Connected neighbourhood of core#auth-service

## Why this exists

Requirement "Base spec compliance": "Every endpoint, status code, and payload shape declared in spec/openapi.yml, verified mechanically by spec/hurl/*.hurl."

## The pieces

You are building "Auth Service", an application component. Owns user registration, login, credential verification, JWT issuance, and current-user get/update. Owns the user-account record. It reads and writes "Follow relationship". It realizes "Authentication API" and "Base spec compliance".

You are building "Authentication API", an application service. Register, login, get current user, update current user.

You are building "Follow relationship", a data object. A directed follower to followee pair between two user accounts.
