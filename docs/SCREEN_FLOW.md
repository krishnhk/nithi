# NITHI — Screen Flow & Navigation Map

Source of truth: the Expo Router tree in `app/` plus the shared UI in `src/ui/` (Expo SDK 58, Expo Router 58). Everything below was read from code, not assumed. Anything not confirmed is marked **Needs Verification** (section 9).

**Not present in the app (so not drawn):** login, registration, forgot password, OTP, profile, logout, payment gateway, browser links. NITHI is offline, single-user, no account. The only external hand-offs are the OS share sheet (WhatsApp image / CSV / JSON export), the OS file picker (backup import) and the OS notification permission.

## 1. Modules

| Module | Colour | Screens |
|---|---|---|
| Launch & onboarding | grey | S00, S01 |
| Main tabs / dashboard | blue | S10–S14 |
| Transactions | green | S11, S50, S51 |
| Accounts | teal | S30–S34 |
| Friends & settle-up | orange | S40–S43 |
| Categories & Insights | purple | S12, S60–S63 |
| Budgets | amber | S13, S70, S71 |
| Notifications | pink | S15 |
| Settings & data | red | S80 |
| Yearly graph | indigo | S20 |

## 2. Screen inventory

| Screen ID | Screen Name | Module | Purpose | Entry Point | Next Screen(s) |
|---|---|---|---|---|---|
| S00 | Splash (native + animated) | Launch | Brand splash while fonts and saved data load | App start | S01 (first run) or S10 |
| S01 | Welcome (4 slides: intro, new/restore, cash+UPI setup, daily reminder) | Launch | One-time onboarding; restore backup | `onboarded=false` redirect | S10, S32 (from slide 3) |
| S10 | Home | Tabs | Month summary, income/expense, poster | Tab "Home"; finish onboarding | S15, S32, S20 (rotate) |
| S11 | Transactions (History) | Transactions | Day-grouped list, In/Out, Income/Expense/Transfer filter, month stepper | Tab "Transactions" | S50 (+ button), S51 (row tap), S20 (rotate) |
| S12 | Insights | Categories | Donut + category list by period | Tab "Insights" | S60, S20 (rotate) |
| S13 | Budgets | Budgets | Gauge + per-category budget list | Tab "Budgets" | S70, S71, S20 (rotate) |
| S14 | More | Tabs | Menu hub | Tab "More" | S30, S40, S61, S80 |
| S15 | Notifications | Notifications | Owe / budget / other notices, swipe-delete, mark read | Home bell | S43, S13 |
| S20 | Yearly graph | Yearly | Landscape yearly chart, year stepper | Rotating phone on S10/S11/S12/S13 | Back to the tab (rotate back / back) |
| S30 | Accounts | Accounts | List of accounts | More → Accounts; S33 Done | S31, S32 |
| S31 | Account detail | Accounts | Balance, transactions, archive/restore | S30 row | S34, back |
| S32 | New account | Accounts | Create account (RHF + Zod) | S30, S10 empty state, S01 slide 3 | S33 |
| S33 | Account added | Accounts | Success confirmation | S32 (replace) | S30 (replace) |
| S34 | Edit account | Accounts | Edit account | S31 Edit | back |
| S40 | Friends (People) | Friends | Who owes whom | More → Friends; split save (S50) | S41, P02 |
| S41 | Person detail | Friends | Shared history, remove | S40 row | S50 (lent/borrowed), S42, S43, back |
| S42 | Receive / pay | Friends | Settle up with a person | S41 | back + toast |
| S43 | Remind | Friends | Compose reminder, copy text, share image | S41, S15, tapped notification | OS share, toast |
| S50 | New transaction | Transactions | Expense / Income / Transfer / Lent / Borrowed, split | S11 + button, S41 | back, or S40 (split save) |
| S51 | Edit transaction | Transactions | Edit or delete | S11/S31/S60 row | back |
| S60 | Category drill-down | Categories | Transactions in one category | S12 | S51 |
| S61 | Manage categories | Categories | Reorder, edit, remove | More, Settings, category sheet | S62, S63 |
| S62 | New category | Categories | Add category | S61 Add | back |
| S63 | Edit category | Categories | Edit category | S61 | back |
| S70 | New budget | Budgets | Add budget for month | S13 | back |
| S71 | Budget detail / edit | Budgets | Edit or delete budget | S13 row | back |
| S80 | Settings | Settings | Theme, default account, currency, UPI, reminder, export/import, erase | More → Settings | S61, popups |

## 3. Popups, sheets, dialogs, toasts

| ID | Name | Opened from | Outcomes |
|---|---|---|---|
| P01 | Add an account first | Tab bar + button with no account | OK → close |
| P02 | Add person | S40 | Save → stays on S40 |
| P03 | Remove person? | S41 | Remove → back to S40; Cancel |
| P04 | Archive / Restore account? | S31 | Confirm (archive goes back); Cancel |
| P05 | Delete this transaction? | S51 | Delete → back; Cancel |
| P06 / P07 | Choose date / time | S50, S51 | Select → close |
| P08 | Category sheet (+ "Manage" link → S61) | S50, S51 | Select; Manage |
| P09 | Account sheet (From / To) | S50, S51 | Select |
| P10 | Lent to / Borrowed from (inline add person) | S50 | Select or add |
| P11 | Split payer picker | S50 split section | Select (Needs Verification) |
| P12 | Delete this budget? | S71 | Delete; Keep it |
| P13 | Choose a category | S70, S71 | Select |
| P14 | Can't remove category | S61 | OK |
| P15 | Remove category? | S61 | Confirm; Cancel |
| P16 | Currency | S80 | Select → app rebuilds screens |
| P17 | Export data (CSV / JSON) | S80 | OS share sheet |
| P18 | Import this data? | S80 after file pick | Import; Cancel |
| P19 | Erase all data? | S80 | Erase everything; closes |
| P20 | UPI ID | S80 | Save |
| P21 | Result notice (e.g. "Data erased") | S80 | Close |
| P22 | Default account picker | S80 | Select (Needs Verification) |
| P23 | "View by" dropdown | S12, S60 | Select period |
| P24 | Notification row menu (mark read/unread) | S15 | inline |
| T01 | Toast: Backup restored / Message copied / Could not create the image / Saved… owes you / settled | S01, S43, S42, S50 | auto-dismiss |

## 4. Screen states

| Screen | Empty | Other states |
|---|---|---|
| S10 | "Add your first account" CTA; "Nothing in <month>" | unread badge on bell |
| S11 | "No transactions yet" / "Nothing this month" | filter tabs |
| S12 | empty illustration | period "all time" has no stepper |
| S15 | "No notifications yet" | read / unread |
| S30 | "No accounts yet" | archived accounts |
| S40 / S41 | "Nothing owed either way" / "Nothing shared with X yet" | settled |
| S43 | "Nothing is pending with X" | |
| S42 | | "Maximum is ₹X" validation |
| S50 / S51 | | field errors ("Choose a category", "Choose who"); S51 "could not be found" |
| S01 | | slide 4 warning when notification permission denied |
| S20 | upright = redirect/close | |
| Loading | — | No in-app loading screen; root returns null until fonts + saved data are ready (S00 covers it) |

## 5. Complete application navigation

```mermaid
flowchart TD
  classDef launch fill:#e5e7eb,stroke:#6b7280,color:#111
  classDef tab fill:#dbeafe,stroke:#2563eb,color:#111
  classDef txn fill:#dcfce7,stroke:#16a34a,color:#111
  classDef acc fill:#ccfbf1,stroke:#0d9488,color:#111
  classDef fr fill:#ffedd5,stroke:#ea580c,color:#111
  classDef cat fill:#f3e8ff,stroke:#9333ea,color:#111
  classDef bud fill:#fef3c7,stroke:#d97706,color:#111
  classDef not fill:#fce7f3,stroke:#db2777,color:#111
  classDef set fill:#fee2e2,stroke:#dc2626,color:#111
  classDef yr fill:#e0e7ff,stroke:#4f46e5,color:#111

  START([App start]):::launch --> S00[S00 Splash]:::launch
  S00 --> D1{Onboarded?}
  D1 -- No --> S01[S01 Welcome]:::launch
  D1 -- Yes --> S10
  S01 -- Start tracking / Skip --> S10
  S01 -- Restore backup --> S10

  subgraph TABS[Bottom tabs]
    S10[S10 Home]:::tab
    S11[S11 Transactions]:::txn
    S12[S12 Insights]:::cat
    S13[S13 Budgets]:::bud
    S14[S14 More]:::tab
  end
  S10 <--> S11 <--> S12 <--> S13 <--> S14

  S10 -- Bell --> S15[S15 Notifications]:::not
  S10 -- Add first account --> S32[S32 New account]:::acc
  TABS -. rotate sideways .-> S20[S20 Yearly graph]:::yr
  S20 -. rotate back / back .-> TABS

  S11 -- + button --> D2{Has account?}
  D2 -- No --> P01[/P01 Add an account first/]:::txn
  D2 -- Yes --> S50[S50 New transaction]:::txn
  S11 -- Row tap --> S51[S51 Edit transaction]:::txn
  S50 -- Save --> S11
  S50 -- Save split --> S40
  S51 -- Save / Delete --> S11

  S12 -- Category --> S60[S60 Category drill-down]:::cat
  S60 -- Row --> S51
  S13 -- Add --> S70[S70 New budget]:::bud
  S13 -- Row --> S71[S71 Budget detail]:::bud

  S14 --> S30[S30 Accounts]:::acc
  S14 --> S40[S40 Friends]:::fr
  S14 --> S61[S61 Manage categories]:::cat
  S14 --> S80[S80 Settings]:::set
  S80 --> S61
  S61 --> S62[S62 New category]:::cat
  S61 --> S63[S63 Edit category]:::cat

  S30 --> S31[S31 Account detail]:::acc
  S30 --> S32
  S32 --> S33[S33 Account added]:::acc
  S33 -- Done --> S30
  S31 -- Edit --> S34[S34 Edit account]:::acc

  S40 --> S41[S41 Person detail]:::fr
  S41 -- Lent / borrowed --> S50
  S41 -- Settle --> S42[S42 Receive / pay]:::fr
  S41 -- Remind --> S43[S43 Remind]:::fr
  S15 -- Owe notice --> S43
  S15 -- Budget notice --> S13
  S43 -- Share --> EXT([OS share sheet / WhatsApp]):::fr
  NOTIF>Tapped owe notification]:::not --> S43
```

## 6. Module flowcharts

### 6.1 Launch & onboarding (S00, S01)
Overview: one-time first-run flow, no account. Entry: app start. Exit: S10. Depends on: Accounts (S32), notifications permission, OS file picker.

```mermaid
flowchart TD
  A([Launch]) --> B[S00 Splash]
  B --> C{settings.onboarded?}
  C -- Yes --> H[S10 Home]
  C -- No --> W1[Slide 1 Intro]
  W1 -- Get started --> W2[Slide 2 New or returning]
  W2 -- Start fresh --> W3[/Slide 3 Cash balance + UPI ID/]
  W2 -- Restore a backup --> F[/OS file picker/]
  F --> V{Valid file?}
  V -- Yes --> T1>Toast: Backup restored] --> H
  V -- No --> T2>Toast: error message] --> W2
  W3 -- Add a bank or wallet --> S32[S32 New account]
  S32 -. back .-> W3
  W3 -- Next --> W4[Slide 4 Daily reminder]
  W4 -- Toggle on --> N{Permission granted?}
  N -- No --> M>Warning text]
  N -- Yes --> W4
  W4 -- Start tracking --> H
  W1 & W2 & W3 -- Skip --> H
  W2 & W3 & W4 -- Back --> W1
```

### 6.2 Transactions (S11, S50, S51)
Overview: log, review, edit, delete money movements. Decision points: account exists; type (expense/income/transfer/lent/borrowed); split on/off; validation. Exits: S11, S40 (split save). Depends on: Accounts, Categories, Friends.

```mermaid
flowchart TD
  S11[S11 Transactions] -- + --> D{Has account?}
  D -- No --> P01[/P01 Add account first/] --> S11
  D -- Yes --> S50[S50 New transaction]
  S50 --> TYPE{Type}
  TYPE -- Expense --> E[/Amount, category, account, date, time, note/]
  TYPE -- Income --> E
  TYPE -- Transfer --> TR[/Amount, From, To account/]
  TYPE -- Lent / Borrowed --> L[/Amount, person/]
  E -. optional .-> SP[Split with friends]
  E & TR & L --> V{Valid?}
  V -- No --> ERR>Inline field errors] --> S50
  V -- Yes, plain --> OK1>Saved] --> S11
  V -- Yes, loan --> OK2>Toast: X owes you / You owe X] --> S11
  V -- Yes, split --> OK3>Toast: split saved] --> S40[S40 Friends]
  S50 -. sheets .-> PS[/P06 date, P07 time, P08 category, P09 account, P10 person/]
  PS -- Manage --> S61[S61 Manage categories]
  S11 -- Row --> S51[S51 Edit transaction]
  S51 -- Save --> S11
  S51 -- Delete --> P05{P05 Delete?}
  P05 -- Delete --> S11
  P05 -- Cancel --> S51
```

### 6.3 Accounts (S30–S34)
Entry: More, Home empty state, onboarding. Exit: S30. Decision: archive vs restore.

```mermaid
flowchart TD
  S30[S30 Accounts] --> E{Any account?}
  E -- No --> EM>Empty: No accounts yet] --> S32
  E -- Yes --> S31[S31 Account detail]
  S30 -- Add --> S32[S32 New account]
  S32 --> V{Valid? name, type, opening balance}
  V -- No --> ER>Inline errors] --> S32
  V -- Yes --> S33[S33 Account added]
  S33 -- Done --> S30
  S31 -- Edit --> S34[S34 Edit account] -- Save --> S31
  S31 -- Archive / Restore --> P04{P04 Confirm?}
  P04 -- Archive --> S30
  P04 -- Restore --> S31
  P04 -- Cancel --> S31
  S31 -- Back --> S30
```

### 6.4 Friends & settle-up (S40–S43)
Entry: More → Friends, split save. Exits: back, OS share. Depends on: Transactions (S50), Notifications (S15).

```mermaid
flowchart TD
  S40[S40 Friends] -- Add person --> P02[/P02 Add person/] --> S40
  S40 -- Row --> S41[S41 Person detail]
  S41 -- Lent --> S50[S50 New transaction lent]
  S41 --> B{Balance?}
  B -- They owe me --> R1[Remind + Receive]
  B -- I owe them --> R2[Pay]
  B -- Zero --> Z>Empty: Nothing shared yet]
  R1 -- Receive --> S42[S42 Receive / pay]
  R2 -- Pay --> S42
  R1 -- Remind --> S43[S43 Remind]
  S42 --> V{Amount valid and account chosen?}
  V -- Over maximum --> MX>Maximum is X] --> S42
  V -- Yes --> T>Toast: settled / still owes] --> S41
  S43 --> TK[/Tick pending items/] --> ACT{Action}
  ACT -- Copy text --> C>Toast: Message copied]
  ACT -- Share on WhatsApp --> IMG{Image created?}
  IMG -- Yes --> OS([OS share sheet])
  IMG -- No --> ER>Toast: Could not create the image]
  S41 -- Remove person --> P03{P03 Remove?}
  P03 -- Remove --> S40
  P03 -- Cancel --> S41
```

### 6.5 Categories & Insights (S12, S60–S63)

```mermaid
flowchart TD
  S12[S12 Insights] -- Period + View by --> P23[/P23 View by/] --> S12
  S12 --> E{Data in period?}
  E -- No --> EM>Empty state]
  E -- Yes --> S60[S60 Category drill-down]
  S60 -- Row --> S51[S51 Edit transaction]
  M[More / Settings / category sheet] --> S61[S61 Manage categories]
  S61 -- Add --> S62[S62 New category] -- Save --> S61
  S61 -- Edit --> S63[S63 Edit category] -- Save --> S61
  S61 -- Remove --> IU{In use?}
  IU -- Yes --> P14[/P14 Can't remove/] --> S61
  IU -- No --> P15{P15 Remove?}
  P15 -- Confirm --> S61
  P15 -- Cancel --> S61
  S61 -- Drag --> S61
```

### 6.6 Budgets (S13, S70, S71)

```mermaid
flowchart TD
  S13[S13 Budgets] -- Add --> S70[S70 New budget]
  S13 -- Row --> S71[S71 Budget detail]
  S70 --> PC[/P13 Choose category + amount/] --> V{Valid?}
  V -- Yes --> S13
  V -- No --> S70
  S71 -- Save --> S13
  S71 -- Delete --> P12{P12 Delete?}
  P12 -- Delete --> S13
  P12 -- Keep it --> S71
  AUTO[Budget reaches 80% or goes over] --> NT>Notification] --> S15[S15 Notifications] -- Tap --> S13
```

### 6.7 Notifications (S15)

```mermaid
flowchart TD
  S10[S10 Home bell] --> S15[S15 Notifications]
  S15 --> E{Any?}
  E -- No --> EM>No notifications yet]
  E -- Yes --> TAP{Action}
  TAP -- Tap budget notice --> S13[S13 Budgets]
  TAP -- Tap owe notice --> S43[S43 Remind]
  TAP -- Swipe left --> DEL[Delete notice]
  TAP -- Menu --> P24[Mark read / unread]
  OS>OS notification tapped] --> S43
```

### 6.8 Settings & data (S80)

```mermaid
flowchart TD
  S80[S80 Settings] --> OPT{Row}
  OPT -- Theme --> TH[Switch theme]
  OPT -- Default account --> P22[/P22 Pick account/]
  OPT -- Currency --> P16[/P16 Currency/] --> RB[App screens rebuild with new symbol]
  OPT -- UPI ID --> P20[/P20 UPI ID/]
  OPT -- Categories --> S61[S61 Manage categories]
  OPT -- Daily reminder --> PERM{Permission?}
  PERM -- Granted --> ON[Reminder on]
  PERM -- Denied --> W>Notice]
  OPT -- Export --> P17[/P17 CSV or JSON/] --> SH([OS share sheet])
  OPT -- Import --> FP[/OS file picker/] --> P18{P18 Import this data?}
  P18 -- Import --> S10[S10 Home with restored data]
  P18 -- Cancel --> S80
  OPT -- Erase all data --> P19{P19 Erase?}
  P19 -- Erase everything --> P21>P21 Data erased] --> S80
  P19 -- Close --> S80
```

### 6.9 Yearly graph (S20)

```mermaid
flowchart TD
  T[S10 / S11 / S12 / S13 upright] -- Phone turned sideways --> S20[S20 Yearly graph]
  S20 -- Year stepper --> S20
  S20 -- Phone turned upright --> T
  S20 -- Back while sideways --> T2[Stay on tab until phone is upright again]
  S20 -- Opened upright --> R{Can go back?}
  R -- Yes --> T
  R -- No --> S10[S10 Home]
```

## 7. User journeys

Authentication-based journeys (registration, login, forgot password, OTP, logout) **do not exist**. The only gate is `onboarded`.

| Journey | Path |
|---|---|
| First launch | S00 → S01 (4 slides) → S10 |
| Returning user | S00 → S10 |
| Restore from backup | S01 slide 2 → file picker → S10; or S80 → Import → P18 → S10 |
| Add first transaction | S10 → S32 → S33 → S30 → S11 → + → S50 → S11 |
| Edit / delete transaction | S11 → S51 → Save, or Delete → P05 → S11 |
| Split a bill | S11 → S50 → split section → save → S40 |
| Lend money and get repaid | S40 → S41 → S50 (lent) → S41 → S42 |
| Remind a friend | S41 → S43 → share image / copy text |
| Create / edit / delete budget | S13 → S70 / S71 → P12 |
| Manage categories | S14 → S61 → S62 / S63 / P14 / P15 |
| Change currency / export / erase | S14 → S80 → P16 / P17 / P19 |
| Error recovery | Inline field errors (S50, S32), toasts (S01, S43), blocked-removal popup (P14), warning when notification permission is denied (S01, S80) |

## 8. Navigation & interaction mapping

| Trigger | Type | From → To |
|---|---|---|
| Tab bar (5 tabs) | Tab | any tab ↔ S10–S14 |
| Rounded + button | FAB (S11 only) | S11 → S50 or P01 |
| Bell icon | Icon | S10 → S15 |
| Phone rotation | Gesture/sensor | S10–S13 ↔ S20 |
| Swipe row | Gesture | S15 delete |
| Long-press and drag | Gesture | S61 reorder |
| Row tap | List | S30→S31, S40→S41, S11→S51, S12→S60, S13→S71, S15→S43/S13 |
| Header Back / chevron | Back | `router.back()` with fallback `replace` to the parent list (`goBack`, S31, S40, S41) |
| Android hardware back | Back | S01 steps back through slides; elsewhere default stack back |
| Notification tap (OS) | External | OS → S43 |
| Share / export | External | S43, S80 → OS share sheet |
| File picker | External | S01, S80 → OS file picker |

## 9. Needs Verification

1. **S01 → S32 → S33 → Done**: checked in the web build. After Done the app lands on Accounts and does not return to Welcome. Still worth confirming on a device. Screenshots: `docs/screen-flow/`.
2. **P11 split payer picker** and **P22 default account picker**: inferred from sheet code in `SplitSection.tsx` and `settings.tsx`; exact triggers not confirmed.
3. **Settings reminder time and theme controls**: the theme switch and reminder time appear in `settings.tsx`; the time picker flow was not traced.
4. **S34 Edit account** and **S63 Edit category** exit paths: assumed `goBack`; confirm.
5. **S71 Budget detail** is the same form as S70 in edit mode; treated as separate screen because it has its own route.
6. **S60 drill-down row taps** go to S51 through `TxnRow`; confirm it is used there.
7. **S20** only works on native; on web rotation handling is skipped.
8. **Budgets history in memory notes says "removed"** but the Budgets tab and routes are in the current code (commit `198542f`). Diagrams follow the code.
9. **Animated splash content** (AnimatedSplash) not inspected beyond its role.
10. No screens were run on a device or emulator for this document.
