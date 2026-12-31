# Spec

## Events

> Draft for Week 1. Review it and rewrite it in your own words.

An event is something that happened in the sender's system, such as `payment.succeeded`.

- **Contains:** a `type` (non-empty text) and a `payload` (a JSON object).
- **Sent with:** `POST /events`.
- **Accepted** means the event and all of its deliveries are saved in Postgres. Only then does the API reply `202 Accepted` with the event id.
- **Invalid body:** the API replies `400` and saves nothing.

## Endpoints (receivers)

A customer URL that receives events.

- **Configured with:** a `url` and the list of `event_types` it subscribes to.
- **Created by:** SQL for now. There is no API for endpoints yet.

## Deliveries and attempts

- **Delivery:** one event going to one endpoint. An event gets one delivery per subscribed endpoint.
- **Tracked per delivery:** a `status` and an `attempt_count`.
- **Attempt:** one try at sending a delivery. Each attempt adds 1 to `attempt_count`.
- **How it is sent:** after the event is saved, each delivery is put on a queue, with the delivery id as the job id. A worker takes the job and sends one `POST` to the endpoint URL with the JSON body `{ "id": <event id>, "type": ..., "payload": ... }`.
- **Timeout:** 10 seconds per attempt. A chosen value, not a measured one.
- **Queueing fails** (for example, Redis is down): the event is still accepted, and its deliveries stay `pending`. Nothing queues them again yet.

## Invariants

1. An accepted event is never lost.
2. An event is saved together with its deliveries, in one transaction, or not at all.
3. An event and endpoint pair has at most one delivery.
4. Subscriptions are matched when the event is accepted. Endpoints added later do not receive earlier events.

## Delivery state machine

States: `pending`, `delivered`, `failed`. Every delivery starts as `pending`.

| From      | To          | When                                                                   |
| --------- | ----------- | ---------------------------------------------------------------------- |
| `pending` | `delivered` | The endpoint answers with a 2xx status.                                |
| `pending` | `failed`    | Any other status (including a redirect), a timeout or a network error. |

`delivered` and `failed` are final for now: a delivery is never sent twice. Retries arrive with the retry policy.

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
