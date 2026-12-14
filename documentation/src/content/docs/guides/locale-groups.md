---
title: Locale groups
description: Use ready-made locale lists such as EUROPE, ASIA and AMERICAS in the locales option.
icon: list-format
---

Groups from the `locales` export replace long lists of codes. Spread them into `locales`, and add any extra codes next to them:

![26 ready-made locale groups in i18n-works](../../../assets/i18n-works/locales.jpg)

```js
// i18n-works.config.js
import { locales } from "i18n-works";

export default {
  // A European product: all EU languages plus the major non-EU ones
  locales: [...locales.EUROPE],

  // A global app: Asia and the Americas (AMERICAS already includes English)
  // locales: [...locales.ASIA, ...locales.AMERICAS],

  // A Nordic site that also ships Estonian
  // locales: [...locales.NORDIC, "et"],
};
```

The `locales` export from `virtual:i18n-works` (runtime delivery) is a different thing: it lists the codes this build ships, so it reflects whichever array you passed to the plugin.

## Available groups

Each group is a plain array of BCP 47 codes. Spread a group so the shared object stays unchanged:

```ts
import i18nWorks, { locales } from "i18n-works";

export default {
  locales: [...locales.EUROPE], // or ["en", ...locales.ASIA]
};
```

| Group                       | Languages                                                                                                             |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `EU`                        | 23 official EU languages                                                                                              |
| `EUROPE`                    | `EU` plus Norwegian, Icelandic, Albanian, Bosnian, Macedonian, Serbian, Ukrainian, Russian, Belarusian, Catalan       |
| `NORDIC`                    | Danish, Finnish, Icelandic, Norwegian, Swedish                                                                        |
| `BALTIC`                    | Estonian, Latvian, Lithuanian                                                                                         |
| `BALKANS`                   | Albanian, Bosnian, Bulgarian, Croatian, Greek, Macedonian, Romanian, Serbian, Slovenian                               |
| `BENELUX`                   | Dutch, French, Luxembourgish                                                                                          |
| `EAST_ASIA`                 | Chinese, Japanese, Korean, Mongolian                                                                                  |
| `SOUTH_ASIA`                | Hindi, Bengali, Urdu, Punjabi, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Nepali, Sinhala                  |
| `SOUTHEAST_ASIA`            | Indonesian, Malay, Burmese, Khmer, Lao, Filipino, Thai, Vietnamese                                                    |
| `CENTRAL_ASIA`              | Kazakh, Kyrgyz, Tajik, Turkmen, Uzbek                                                                                 |
| `CAUCASUS`                  | Armenian, Azerbaijani, Georgian                                                                                       |
| `ASIA`                      | `EAST_ASIA`, `SOUTH_ASIA`, `SOUTHEAST_ASIA`, `CENTRAL_ASIA`, `CAUCASUS`                                               |
| `MIDDLE_EAST`               | Arabic, Persian, Hebrew, Turkish, Kurdish                                                                             |
| `AFRICA`                    | Arabic, French, Portuguese, Swahili, Amharic, Hausa, Yoruba, Igbo, Zulu, Xhosa, Afrikaans, Somali, Kinyarwanda, Wolof |
| `NORTH_AMERICA`             | English, French, Spanish                                                                                              |
| `CENTRAL_AMERICA_CARIBBEAN` | Spanish, English, French, Haitian Creole, Dutch                                                                       |
| `SOUTH_AMERICA`             | Spanish, Portuguese, Quechua, Guarani, Aymara                                                                         |
| `AMERICAS`                  | `NORTH_AMERICA`, `CENTRAL_AMERICA_CARIBBEAN`, `SOUTH_AMERICA`                                                         |
| `OCEANIA`                   | English, Maori, Samoan, Tongan                                                                                        |
| `ASEAN`                     | `SOUTHEAST_ASIA` languages plus English (working language)                                                            |
| `MERCOSUR`                  | Spanish, Portuguese, Guarani                                                                                          |
| `GCC`                       | Arabic, English                                                                                                       |
| `CIS`                       | Russian, Belarusian, Armenian, Azerbaijani, Kazakh, Kyrgyz, Tajik, Uzbek                                              |
| `G7`                        | English, French, German, Italian, Japanese                                                                            |
| `FRANCOPHONE`               | French, Haitian Creole, Wolof, Lingala, Kinyarwanda                                                                   |
| `WORLDWIDE_POPULAR`         | The 17 languages with the most speakers worldwide, including English, Chinese, Hindi, Spanish, and Arabic             |
