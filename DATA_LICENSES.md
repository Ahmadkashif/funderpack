# Licences of data, models and fonts

Read on 2026-12-31.

## In this product
| What | Licence | Source |
|---|---|---|
| `models/reader.onnx`, `models/reader-letters.json` (PP-OCRv5 English mobile reader by PaddlePaddle) | Apache 2.0, stated on its page as "license: apache-2.0". Text in `models/LICENSE-Apache-2.0.txt`. We did not change the model. The letters file was taken from its settings | https://huggingface.co/PaddlePaddle/en_PP-OCRv5_mobile_rec_onnx |
| Archivo, also trimmed to the letters we use in `src/app/fonts/` | SIL Open Font License 1.1, `licenses/Archivo-OFL.txt` | https://github.com/Omnibus-Type/Archivo |
| Atkinson Hyperlegible Next | SIL Open Font License 1.1, `licenses/AtkinsonHyperlegibleNext-OFL.txt` | https://github.com/googlefonts/atkinson-hyperlegible-next |
| The sample workspace | Made up by us | |

The model's sha256 is `b5f833dfc5d0eb71da397b4efa06ebeee9b431b690a47d6af40d77d8eabc557f`.

## Used for testing only, not in this product
| What | Licence | Source |
|---|---|---|
| GNHK, real handwriting. Lee, Chung and Lee, "GNHK: A Dataset for English Handwriting in the Wild", ICDAR 2021 | "free to download under a CC-BY-4.0 License" | https://github.com/GoodNotes/GNHK-dataset |
| FEBRL data sets 3 and 4, made-up people with typing errors, from the Python Record Linkage Toolkit | BSD 3-Clause | https://github.com/J535D165/recordlinkage |
| IRS list of exempt organizations, used only to count buyers | US government work | https://www.irs.gov/pub/irs-soi/eo1.csv |

We do not use the IAM handwriting set, because it is for research only.

## The made-up sample sheet
`public/sample-sheet.jpg` is a picture we drew with four handwriting fonts. The font files are not in this product, and their licences are in `licenses/`: Caveat, Reenie Beanie, Shadows Into Light and Nothing You Could Do, all SIL Open Font License 1.1, from https://www.npmjs.com/org/fontsource.
