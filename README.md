# webhook-gateway

A service that accepts events and delivers them reliably to customer endpoints.

> **Status:** early development. The project skeleton is in place; the features below are being built step by step. See the [roadmap](ROADMAP.md).

## In simple terms

A webhook is one app telling another that something happened, by sending an HTTP request to a URL.

Think of this gateway as a dispatch rider. It gets a package (an event, such as "payment succeeded") and an address (the customer's URL). If nobody is home, the rider does not throw the package away. They write it down and come back later, waiting a bit longer each time. After too many tries, the package goes on a "failed deliveries" shelf, where someone can fix the problem and send it again.

## The problem

When one app calls another app's URL, the receiver may be down, slow or returning errors, or the network may drop.

- **Send once and forget:** the message is lost, and the receiver never knows the payment succeeded.
- **Retry carelessly:** the receiver gets the same message many times, or is flooded while it is already struggling.

## Why it matters

Payment, shipping and messaging companies rely on webhooks to tell other systems what happened. A lost message can mean a paid order that never ships.

## How it will work

1. **Store first:** save the event before doing anything else.
2. **Deliver in the background:** a queue hands each delivery to a worker.
3. **Retry with backoff and jitter:** wait longer after each failure, plus a little randomness so retries do not all hit at once.
4. **Classify failures:** retry timeouts and 5xx errors; stop on most 4xx errors.
5. **Dead-letter and replay:** after too many failures, set the delivery aside so it can be replayed by hand.
6. **Sign requests:** let the receiver verify who sent the message.
7. **Limit the rate:** avoid overwhelming a slow endpoint.

## Architecture

TBD: architecture diagram goes here.

## How to run

TBD: one command, added once it works.

## Failure scenarios

| Scenario | What happens | How it is tested |
| -------- | ------------ | ---------------- |
|          |              |                  |
|          |              |                  |
|          |              |                  |

## Results

TBD, measure it myself

## What I would do next

TBD
