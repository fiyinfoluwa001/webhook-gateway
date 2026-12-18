# Spec

## Events

_Write: what an event is, what it contains, and what "accepted" means._

## Endpoints (receivers)

_Write: what a customer endpoint is and what is configured for each one._

## Deliveries and attempts

_Write: how an event, a delivery and an attempt relate to each other._

## Invariants

_Write: the statements that must always be true, even after a crash._

## Delivery state machine

_Write: every state, every allowed transition, and what triggers each one._

## Retry policy (backoff and jitter)

_Write: the backoff formula, the kind of jitter, the limits, and why you chose them._

## Error classification table

_Write: one row per outcome, including which 4xx responses are exceptions and why._

| Outcome  | Retry or stop | Why |
| -------- | ------------- | --- |
| Timeout  | Retry         |     |
| 5xx      | Retry         |     |
| Most 4xx | Stop          |     |

## Signing scheme

_Write: what is signed, how, which headers carry it, and how a receiver verifies it._

## Rate limiting

_Write: what is limited per endpoint and what happens to deliveries over the limit._

## Dead-letter and replay

_Write: when a delivery is dead-lettered and how it can be replayed._

## Out of scope

_Write: what this project deliberately does not do._
