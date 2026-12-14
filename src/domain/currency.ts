export interface Currency { code: string; name: string; symbol: string; locale: string; decimals: number }

/** [code, name, symbol, decimals, locale]. An empty symbol falls back to the code, e.g. "CHF 1,200". */
type Row = [string, string, string, number, string?];
const POPULAR: Row[] = [
  ['INR', 'Indian rupee', '₹', 2, 'en-IN'], ['USD', 'US dollar', '$', 2, 'en-US'], ['EUR', 'Euro', '€', 2, 'en-IE'], ['GBP', 'British pound', '£', 2, 'en-GB'],
  ['AED', 'UAE dirham', '', 2, 'en-AE'], ['SAR', 'Saudi riyal', '', 2, 'en-SA'], ['SGD', 'Singapore dollar', 'S$', 2, 'en-SG'], ['AUD', 'Australian dollar', 'A$', 2, 'en-AU'],
  ['CAD', 'Canadian dollar', 'C$', 2, 'en-CA'], ['JPY', 'Japanese yen', '¥', 0, 'ja-JP'],
];
const MORE: Row[] = [
  ['AFN', 'Afghan afghani', '', 2], ['ALL', 'Albanian lek', '', 2], ['DZD', 'Algerian dinar', '', 2], ['AOA', 'Angolan kwanza', 'Kz', 2], ['ARS', 'Argentine peso', 'AR$', 2],
  ['AMD', 'Armenian dram', '', 2], ['AWG', 'Aruban florin', 'ƒ', 2], ['AZN', 'Azerbaijani manat', '', 2], ['BSD', 'Bahamian dollar', 'B$', 2], ['BHD', 'Bahraini dinar', '', 3],
  ['BDT', 'Bangladeshi taka', '', 2, 'en-IN'], ['BBD', 'Barbadian dollar', 'Bds$', 2], ['BYN', 'Belarusian ruble', 'Br', 2], ['BZD', 'Belize dollar', 'BZ$', 2], ['BMD', 'Bermudian dollar', 'BD$', 2],
  ['BTN', 'Bhutanese ngultrum', 'Nu', 2, 'en-IN'], ['BOB', 'Bolivian boliviano', 'Bs', 2], ['BAM', 'Bosnia-Herzegovina mark', 'KM', 2], ['BWP', 'Botswana pula', 'P', 2], ['BRL', 'Brazilian real', 'R$', 2],
  ['BND', 'Brunei dollar', 'B$', 2], ['BGN', 'Bulgarian lev', 'лв', 2], ['BIF', 'Burundian franc', '', 0], ['KHR', 'Cambodian riel', '', 2], ['CVE', 'Cape Verdean escudo', '', 2],
  ['KYD', 'Cayman Islands dollar', 'CI$', 2], ['XAF', 'Central African CFA franc', '', 0], ['XPF', 'CFP franc', '', 0], ['CLP', 'Chilean peso', 'CLP$', 0], ['CNY', 'Chinese yuan', 'CN¥', 2],
  ['COP', 'Colombian peso', 'COL$', 2], ['KMF', 'Comorian franc', '', 0], ['CDF', 'Congolese franc', '', 2], ['CRC', 'Costa Rican colón', '₡', 2], ['CUP', 'Cuban peso', '', 2],
  ['CZK', 'Czech koruna', 'Kč', 2], ['DKK', 'Danish krone', 'kr', 2], ['DJF', 'Djiboutian franc', '', 0], ['DOP', 'Dominican peso', 'RD$', 2], ['XCD', 'East Caribbean dollar', 'EC$', 2],
  ['EGP', 'Egyptian pound', 'E£', 2], ['ERN', 'Eritrean nakfa', '', 2], ['ETB', 'Ethiopian birr', '', 2], ['FKP', 'Falkland Islands pound', 'FK£', 2], ['FJD', 'Fijian dollar', 'FJ$', 2],
  ['GMD', 'Gambian dalasi', '', 2], ['GEL', 'Georgian lari', '', 2], ['GHS', 'Ghanaian cedi', 'GH₵', 2], ['GIP', 'Gibraltar pound', '', 2], ['GTQ', 'Guatemalan quetzal', 'Q', 2],
  ['GNF', 'Guinean franc', '', 0], ['GYD', 'Guyanese dollar', 'G$', 2], ['HTG', 'Haitian gourde', '', 2], ['HNL', 'Honduran lempira', 'L', 2], ['HKD', 'Hong Kong dollar', 'HK$', 2],
  ['HUF', 'Hungarian forint', 'Ft', 2], ['ISK', 'Icelandic króna', 'kr', 0], ['IDR', 'Indonesian rupiah', 'Rp', 2], ['IRR', 'Iranian rial', '', 2], ['IQD', 'Iraqi dinar', '', 0],
  ['ILS', 'Israeli shekel', '₪', 2], ['JMD', 'Jamaican dollar', 'J$', 2], ['JOD', 'Jordanian dinar', '', 3], ['KZT', 'Kazakhstani tenge', '', 2], ['KES', 'Kenyan shilling', 'KSh', 2],
  ['KWD', 'Kuwaiti dinar', '', 3], ['KGS', 'Kyrgyzstani som', '', 2], ['LAK', 'Lao kip', '', 2], ['LBP', 'Lebanese pound', 'L£', 2], ['LSL', 'Lesotho loti', '', 2],
  ['LRD', 'Liberian dollar', 'L$', 2], ['LYD', 'Libyan dinar', '', 3], ['MOP', 'Macanese pataca', '', 2], ['MKD', 'Macedonian denar', '', 2], ['MGA', 'Malagasy ariary', '', 2],
  ['MWK', 'Malawian kwacha', '', 2], ['MYR', 'Malaysian ringgit', 'RM', 2], ['MVR', 'Maldivian rufiyaa', '', 2], ['MRU', 'Mauritanian ouguiya', '', 2], ['MUR', 'Mauritian rupee', '₨', 2],
  ['MXN', 'Mexican peso', 'MX$', 2], ['MDL', 'Moldovan leu', '', 2], ['MNT', 'Mongolian tögrög', '', 2], ['MAD', 'Moroccan dirham', '', 2], ['MZN', 'Mozambican metical', '', 2],
  ['MMK', 'Myanmar kyat', '', 2], ['NAD', 'Namibian dollar', 'N$', 2], ['NPR', 'Nepalese rupee', 'Rs', 2, 'en-IN'], ['ANG', 'Netherlands Antillean guilder', 'ƒ', 2], ['TWD', 'New Taiwan dollar', 'NT$', 2],
  ['NZD', 'New Zealand dollar', 'NZ$', 2], ['NIO', 'Nicaraguan córdoba', 'C$', 2], ['NGN', 'Nigerian naira', '₦', 2], ['KPW', 'North Korean won', '', 2], ['NOK', 'Norwegian krone', 'kr', 2],
  ['OMR', 'Omani rial', '', 3], ['PKR', 'Pakistani rupee', '₨', 2, 'en-IN'], ['PAB', 'Panamanian balboa', 'B/.', 2], ['PGK', 'Papua New Guinean kina', '', 2], ['PYG', 'Paraguayan guaraní', '₲', 0],
  ['PEN', 'Peruvian sol', 'S/', 2], ['PHP', 'Philippine peso', '₱', 2], ['PLN', 'Polish złoty', 'zł', 2], ['QAR', 'Qatari riyal', '', 2], ['RON', 'Romanian leu', 'lei', 2],
  ['RUB', 'Russian ruble', '₽', 2], ['RWF', 'Rwandan franc', '', 0], ['SHP', 'Saint Helena pound', '', 2], ['WST', 'Samoan tālā', '', 2], ['STN', 'São Tomé dobra', '', 2],
  ['RSD', 'Serbian dinar', '', 2], ['SCR', 'Seychellois rupee', '', 2], ['SLE', 'Sierra Leonean leone', '', 2], ['SBD', 'Solomon Islands dollar', 'SI$', 2], ['SOS', 'Somali shilling', '', 2],
  ['ZAR', 'South African rand', 'R', 2], ['KRW', 'South Korean won', '₩', 0], ['SSP', 'South Sudanese pound', '', 2], ['LKR', 'Sri Lankan rupee', 'Rs', 2, 'en-IN'], ['SDG', 'Sudanese pound', '', 2],
  ['SRD', 'Surinamese dollar', 'Sr$', 2], ['SZL', 'Swazi lilangeni', '', 2], ['SEK', 'Swedish krona', 'kr', 2], ['CHF', 'Swiss franc', '', 2], ['SYP', 'Syrian pound', '', 2],
  ['TJS', 'Tajikistani somoni', '', 2], ['TZS', 'Tanzanian shilling', 'TSh', 2], ['THB', 'Thai baht', '฿', 2], ['TOP', 'Tongan paʻanga', 'T$', 2], ['TTD', 'Trinidad and Tobago dollar', 'TT$', 2],
  ['TND', 'Tunisian dinar', '', 3], ['TRY', 'Turkish lira', '₺', 2], ['TMT', 'Turkmenistan manat', '', 2], ['UGX', 'Ugandan shilling', 'USh', 0], ['UAH', 'Ukrainian hryvnia', '₴', 2],
  ['UYU', 'Uruguayan peso', '$U', 2], ['UZS', 'Uzbekistani som', '', 2], ['VUV', 'Vanuatu vatu', '', 0], ['VES', 'Venezuelan bolívar', 'Bs.S', 2], ['VND', 'Vietnamese đồng', '₫', 0],
  ['XOF', 'West African CFA franc', '', 0], ['YER', 'Yemeni rial', '', 2], ['ZMW', 'Zambian kwacha', 'ZK', 2], ['ZWL', 'Zimbabwean dollar', '', 2],
];
const toCurrency = ([code, name, symbol, decimals, locale]: Row): Currency => ({ code, name, symbol: symbol || `${code} `, locale: locale ?? 'en-US', decimals });
/** Currencies the app can show, in alphabetical order by name. Amounts are only formatted with the chosen symbol; nothing is converted. */
export const CURRENCIES: Currency[] = [...POPULAR, ...MORE].sort((a, b) => a[1].localeCompare(b[1])).map(toCurrency);
export const DEFAULT_CURRENCY = 'INR';
export const currencyOf = (code?: string): Currency => CURRENCIES.find(c => c.code === code) ?? CURRENCIES.find(c => c.code === DEFAULT_CURRENCY)!;

/** `1,24,300` style grouping for rupees, the local grouping for the others. `sign` adds a + to positive amounts. */
export function money(n: number, code?: string, sign = false): string {
  const c = currencyOf(code);
  return `${n < 0 ? '−' : sign ? '+' : ''}${c.symbol}${Math.abs(n).toLocaleString(c.locale, { maximumFractionDigits: c.decimals })}`;
}
