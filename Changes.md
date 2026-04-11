# FridgePolice Implementation Notes

This document outlines how the FridgePolice prototype handles the four "roommate disaster" scenarios.

## 🚀 Scenario 1: The Concurrency Collision
**Problem**: Two roommates request the last portion of food at the same time, leading to over-consumption in the digital state.
**Solution**: 
- **Atomic State Transitions**: Every request is processed through a "State Guard" that checks availability at the moment of execution.
- **Optimistic UI with Pessimistic Verification**: While the UI responds instantly, the background state engine uses a "First-to-Process" lock. If two requests for 25% of a 25% item hit the "server" simultaneously, only the first transaction is committed; the second receives a `409 Conflict` (Insufficient Quantity) error.
- **Visual Feedback**: The app demonstrates this by simulating a slight network delay and showing how the second request is gracefully rejected.

## 👻 Scenario 2: The Spoilage Ghost
**Problem**: Approved portions are never eaten, leading to "hanging" state and incorrect cost splits.
**Solution**:
- **TTL (Time To Live) Approvals**: Every approved request has an expiration timer (demo set to 30 seconds for visible effect).
- **Auto-Reversion**: If the portion isn't marked as "Consumed" within the time limit, the approval expires, the quantity is released back to the fridge (or marked as spoiled), and the user is notified.
- **Fair Cost Invalidation**: Costs are only finalized upon consumption or explicit spoiled-state confirmation.

## 🏷️ Scenario 3: The Identical Item Bug
**Problem**: Multiple identical items (e.g., two Heinz Ketchup bottles) confuse the system.
**Solution**:
- **Unique Inventory ID (UID)**: Every item added to the fridge is assigned a globally unique ID (UUID) regardless of its name.
- **Metadata Context**: The app tracks and displays "Owner" and "Timestamp Added" as secondary identifiers. In the UI, even if two bottles look identical, their "digital fingerprint" ensures that requesting a portion from Bottle A never affects Bottle B.

## 🕵️ Scenario 4: The Phantom Eater
**Problem**: Physical fridge state doesn't match the digital one (someone ate it without logging).
**Solution**:
- **Audit/Reality Check Button**: Every item has a "Report Missing" or "Audit Reality" action.
- **Permanent Correction**: Any roommate can trigger a "Phantom Consumption" event. This immediately forces the digital state to 0% and logs a "Discrepancy Event" to inform the owner that the item is physically gone, preventing further stale requests.

## 🛠️ Stack & Aesthetics
- **Framework**: React 18 (Vite)
- **Animation**: Framer Motion for sleek, premium feedback
- **Icons**: Lucide React
- **Design System**: Custom CSS with Glassmorphism and Dark Mode aesthetics.
