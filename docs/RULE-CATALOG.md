# Detection rule catalog

Each registry rule has positive and negative fixtures in `tests/engine.test.ts`. Text rules also inspect text containing URLs. Independent static URL checks are documented inside the URL module.

The severity bands describe an individual rule weight. They are separate from overall verdict bands. Rules in the same category may overlap and work on related text. The engine retains one contribution per rule ID. Outputs from different rules can still be correlated. A pattern match cannot verify the sender or intent. Language notes describe intended coverage.

| ID | Purpose | Category | Severity | Weight | Input | Language coverage |
| --- | --- | --- | --- | ---: | --- | --- |
| `otp_request` | Asks for your OTP / one-time password | credential_theft | high | 0.65 | text | English-led |
| `pin_request` | Asks for your PIN | credential_theft | high | 0.60 | text | English-led |
| `password_request` | Asks for your password or login | credential_theft | high | 0.60 | text | English-led |
| `card_details_request` | Asks for card details | credential_theft | high | 0.55 | text | English-led |
| `aadhaar_request` | Asks for your Aadhaar number | credential_theft | high | 0.55 | text | English-led |
| `pan_request` | Asks for your PAN | credential_theft | medium | 0.50 | text | English-led |
| `screen_share_request` | Asks to share your screen / install remote-access software | credential_theft | high | 0.70 | text | English-led |
| `account_verify_request` | Asks you to "verify your account" | credential_theft | medium | 0.45 | text | English-led |
| `login_to_confirm` | Asks you to log in to "confirm" something | credential_theft | medium | 0.45 | text | English-led |
| `kyc_document_request` | Asks you to send KYC documents | credential_theft | medium | 0.45 | text | English-led |
| `within_24h` | Sets a short deadline | urgency | medium | 0.50 | text | English-led |
| `immediately_act` | Says to act immediately | urgency | medium | 0.40 | text | English-led |
| `account_suspended` | Threatens to block or suspend your account | urgency | high | 0.55 | text | English-led |
| `last_warning` | Calls itself a "last warning" | urgency | medium | 0.50 | text | English-led |
| `legal_action` | Threatens legal action | urgency | high | 0.55 | text | English-led |
| `arrest_threat` | Threatens arrest or detention | urgency | high | 0.60 | text | English-led |
| `sim_deactivate` | Threatens to deactivate your SIM | urgency | high | 0.55 | text | English-led |
| `expires_today` | Says something expires today | urgency | medium | 0.45 | text | English-led |
| `won_prize` | Tells you that you have won something | financial_lure | high | 0.55 | text | English-led |
| `lottery_claim` | Talks about lottery winnings | financial_lure | high | 0.55 | text | English-led |
| `guaranteed_returns` | Promises guaranteed returns | financial_lure | medium | 0.50 | text | English-led |
| `double_money` | Promises to double your money | financial_lure | high | 0.60 | text | English-led |
| `easy_income` | Pitches easy work-from-home income | financial_lure | medium | 0.50 | text | English-led |
| `reward_claim` | Asks you to claim a reward | financial_lure | medium | 0.45 | text | English-led |
| `loan_approval_easy` | Pitches an instant loan with no documents | financial_lure | medium | 0.40 | text | English-led |
| `cashback_offer` | Advertises an unusually large cashback | financial_lure | medium | 0.30 | text | English-led |
| `investment_pitch` | Pitches an investment or trading opportunity | financial_lure | medium | 0.45 | text | English-led |
| `fake_refund_offer` | Offers a refund or extra money back | financial_lure | medium | 0.45 | text | English-led |
| `bank_impersonation` | Claims to be your bank | impersonation | medium | 0.45 | text | English-led |
| `rbi_impersonation` | Claims to be the RBI or a regulator | impersonation | high | 0.55 | text | English-led |
| `income_tax_impersonation` | Claims to be the Income Tax department | impersonation | medium | 0.50 | text | English-led |
| `courier_impersonation` | Claims to be a courier or delivery company | impersonation | medium | 0.40 | text | English-led |
| `telecom_impersonation` | Claims to be your telecom provider | impersonation | medium | 0.40 | text | English-led |
| `ecommerce_impersonation` | Claims to be Amazon / Flipkart support | impersonation | medium | 0.40 | text | English-led |
| `gov_scheme_impersonation` | Claims to be a government scheme | impersonation | medium | 0.45 | text | English-led |
| `tech_support_impersonation` | Claims to be tech support | impersonation | high | 0.65 | text | English-led |
| `customer_care_generic` | Pushes a generic "customer care" number | impersonation | medium | 0.35 | text | English-led |
| `gift_card_payment` | Demands payment in gift cards | payment_redflag | high | 0.70 | text | English-led |
| `crypto_payment` | Demands payment in crypto | payment_redflag | high | 0.65 | text | English-led |
| `wire_transfer` | Demands a wire transfer | payment_redflag | medium | 0.50 | text | English-led |
| `fee_to_release` | Asks for money to "release" something | payment_redflag | high | 0.60 | text | English-led |
| `processing_fee` | Charges a "processing fee" upfront | payment_redflag | medium | 0.45 | text | English-led |
| `refundable_deposit` | Asks for a refundable deposit | payment_redflag | medium | 0.50 | text | English-led |
| `whatsapp_contact` | Moves the conversation to WhatsApp | contact_pattern | low | 0.25 | text | English-led |
| `telegram_contact` | Moves the conversation to Telegram | contact_pattern | medium | 0.30 | text | English-led |
| `wrong_number_opener` | Opens with a "wrong number" style greeting | contact_pattern | medium | 0.30 | text | English-led |
| `secrecy_request` | Asks you to keep it secret | contact_pattern | medium | 0.45 | text | English-led |
| `one_time_contact` | Instructs you to contact only through one channel | contact_pattern | medium | 0.35 | text | English-led |
| `excessive_caps` | Large blocks of capital letters | language_quality | low | 0.10 | text | English-led |
| `excessive_exclamation` | Many exclamation marks | language_quality | low | 0.12 | text | English-led |
| `heavy_emoji_money` | Money emoji used as decoration | language_quality | low | 0.08 | text | English-led |
| `odd_spacing` | Odd spacing or line breaks | language_quality | low | 0.15 | text | English-led |
| `upi_collect_in` | UPI Collect request | regional | high | 0.60 | text | English, Hinglish |
| `kyc_pending_in` | "KYC pending / expired" threat | regional | high | 0.55 | text | English, Hinglish |
| `pan_update_required` | "PAN card update required" threat | regional | medium | 0.45 | text | English, Hinglish |
| `bill_disconnection` | Threatens disconnection of a utility | regional | medium | 0.50 | text | English, Hinglish |
| `bill_mention` | Mentions a utility bill | regional | low | 0.15 | text | English, Hinglish |
| `fastag_challan` | FASTag / e-challan payment demand | regional | medium | 0.45 | text | English, Hinglish |
| `fake_job_task` | Fake part-time / task-based job | regional | high | 0.55 | text | English, Hinglish |
| `digital_arrest_in` | "Digital arrest" / cyber-cell threat | regional | high | 0.65 | text | English, Hinglish |
| `customs_parcel` | Customs parcel fee scam | regional | medium | 0.50 | text | English, Hinglish |
| `loan_app_threat` | Loan app extortion threat | regional | medium | 0.50 | text | English, Hinglish |
| `hinglish_urgency` | Romanized Hinglish urgency words | regional | medium | 0.35 | text | English, Hinglish |
| `hinglish_money` | Romanized Hinglish money pitch | regional | medium | 0.35 | text | English, Hinglish |
| `hinglish_click` | Romanized "click on the link" instruction | regional | medium | 0.40 | text | English, Hinglish |
| `hindi_code_request` | Requests an authentication code in Hindi | credential_theft | high | 0.65 | text | Hindi |
