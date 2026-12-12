# Sella: an AI sales assistant prototype

Sella was my first AI product: an early prototype of a sales assistant for e-commerce, built between March and June 2026. This repository holds its landing page, the interactive web demo and the first version of its chat server.

## The problem

Researching conversational commerce in Uruguay and Argentina, I noticed that most store chatbots answered questions but did little to help close a sale. Customers who were ready to buy still had to find the right product, size and checkout page on their own.

## The idea

An assistant designed to sell, not just respond. In the intended product, Sella would:

- understand what a customer needs with one or two short questions,
- recommend a specific product from the store's catalog,
- guide the conversation toward a purchase decision,
- hand the customer a checkout link,
- eventually run inside messaging channels such as WhatsApp.

Only part of this was built. The next two sections separate what exists from what was planned.

## What was built

- **Landing page** explaining the problem and the solution, with an English/Spanish toggle.
- **Interactive web demo**: a chat in the browser, with streamed replies, the full conversation history sent on each turn, and replies in the language selected on the page.
- **Demonstration catalog**: a fictional clothing store (`catalog/demo-store`), with products and store policies. No real store is connected.
- **Product recommendations** drawn only from that catalog.
- **Simulated checkout**: the assistant hands over a link to a demo checkout page (`public/demo-checkout.html`). No order is created and no payment is taken.
- **Chat server, first version** (`server/`, March–April 2026): Node.js and Express, with rule-based product matching; its earliest version also used an OpenAI model as a fallback. It is kept for reference and is no longer deployed: the site in `public/` is served as static files, and the demo talks to the June backend.
- **Agent backend, June 2026**: a Claude-based backend in a separate repository, which the demo calls from June onward.

## What was not built

- **No WhatsApp integration.** There is no WhatsApp Business API code in this repository or in the backend.
- No payment processing, order management or connection to a real store.
- No production deployment for real customers.

## Technologies

JavaScript, Node.js, Express, the OpenAI API (first version), Anthropic Claude (June backend), HTML and CSS, and Vercel.

## Timeline

From the commit history:

- **24 March to 4 April 2026**: first chat server, demo pages and demonstration catalog.
- **18 May 2026**: landing-page preview image and meta tags.
- **9 to 11 June 2026**: the demo connected to the new Claude-based backend; English and Spanish, streamed replies and the checkout handover.

## Status

An early prototype, with no development since June 2026. I showed it to potential customers directly, with demo links and personalized Loom videos explaining the problem and the solution. It did not reach paying customers.

## Why it matters

Sella was the first time I found a market problem, built an AI product on my own and put it in front of customers. That experience shaped how I approached [ScoutHalo](https://www.scouthalo.com), whose development it partly overlapped.

---

Built by Facundo Franco · [facundofranco.com](https://facundofranco.com)
