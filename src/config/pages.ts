/**
 * pages — the plan's DESIGNED public pages as data: ONE spec per page (`orchestrator/pagespec.py`), generated
 * from plan + structure. Its parts are in the plural (sources with their role, creates, selections,
 * counters, previews, extras); `src/config/entries.ts` and `src/config/lists.ts` are VIEWS of it.
 */
import type { PageSpec } from '@/lib/journey/pageSpec';

/** slug → the page's spec. Empty when the plan has no designed page shape. */
export const PAGES: Record<string, PageSpec> = {
  "zeltlager-anmeldung": {
    "slug": "zeltlager-anmeldung",
    "shape": "entry",
    "frame": {
      "link": null
    },
    "sources": [],
    "creates": [
      {
        "role": "main",
        "entity": "anmeldungen",
        "fields": [
          {
            "key": "vorname",
            "required": true
          },
          {
            "key": "nachname",
            "required": true
          },
          {
            "key": "strasse",
            "required": true
          },
          {
            "key": "hausnummer",
            "required": true
          },
          {
            "key": "postleitzahl",
            "required": true
          },
          {
            "key": "ort",
            "required": true
          },
          {
            "key": "telefon",
            "required": true
          },
          {
            "key": "email",
            "required": true
          },
          {
            "key": "verbindlich_bestaetigt",
            "required": true
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": null,
        "shownRef": null
      },
      {
        "role": "children",
        "entity": "kinder",
        "fields": [
          {
            "key": "kind_vorname",
            "required": true
          },
          {
            "key": "kind_nachname",
            "required": true
          },
          {
            "key": "geburtsdatum",
            "required": true
          },
          {
            "key": "tshirt_groesse",
            "required": true
          },
          {
            "key": "schwimmer",
            "required": false
          },
          {
            "key": "allergien_medikamente",
            "required": false
          },
          {
            "key": "wunschgruppe",
            "required": true,
            "pick": {
              "entity": "zeltgruppen",
              "title": "gruppenname"
            }
          },
          {
            "key": "notfall_vorname",
            "required": true
          },
          {
            "key": "notfall_nachname",
            "required": true
          },
          {
            "key": "notfall_telefon",
            "required": true
          },
          {
            "key": "notfall_beziehung",
            "required": true
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "ref": "anmeldung"
      }
    ],
    "selections": [],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {
      "zeltgruppen": [
        "gruppenname"
      ]
    },
    "choices": [
      {
        "id": "cap:children",
        "on": {
          "part": "children",
          "field": null
        },
        "source": {
          "kind": "keys",
          "fields": []
        },
        "taken": null,
        "max": {
          "each": null,
          "stock": null,
          "perSend": 5
        }
      }
    ]
  }
};
