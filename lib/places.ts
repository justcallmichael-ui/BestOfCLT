/**
 * Where each contest place is. Only the area name and the Google place id are kept (the id is what
 * opens the right Google listing). Hours, reviews and photos stay on Google, so they are never stale here.
 */
export const AREAS = {
  uptown: { name: "Uptown", title: "Uptown Charlotte and Nearby" },
  "noda-plaza": { name: "NoDa, The Plaza and Camp North End", title: "NoDa, The Plaza and Camp North End, Charlotte" },
  "south-end-dilworth": { name: "South End and Dilworth", title: "South End and Dilworth, Charlotte" },
  "elizabeth-myers-park": { name: "Elizabeth and Myers Park", title: "Elizabeth and Myers Park, Charlotte" },
  southpark: { name: "SouthPark and Montford", title: "SouthPark and Montford, Charlotte" },
  "east-charlotte": { name: "East Charlotte", title: "East Charlotte" },
  "ballantyne-south-charlotte": { name: "Ballantyne and South Charlotte", title: "Ballantyne and South Charlotte" },
  "university-city": { name: "University City and Highland Creek", title: "University City and Highland Creek, Charlotte" },
  "steele-creek": { name: "Steele Creek and South Tryon", title: "Steele Creek and South Tryon, Charlotte" },
  "matthews-mint-hill": { name: "Matthews and Mint Hill", title: "Matthews and Mint Hill, NC" },
  "lake-norman": { name: "Lake Norman", title: "Lake Norman, NC" },
  "union-county": { name: "Waxhaw, Monroe and Indian Trail", title: "Waxhaw, Monroe and Indian Trail, NC" },
  "fort-mill-rock-hill": { name: "Fort Mill and Rock Hill", title: "Fort Mill and Rock Hill, SC" },
  "concord-kannapolis": { name: "Concord and Kannapolis", title: "Concord and Kannapolis, NC" },
} as const;
export type AreaSlug = keyof typeof AREAS;
export type Spot = { label: string; area: AreaSlug; placeId: string };
export type PlaceInfo = { slug: string; name: string; handle: string; spots: Spot[] };

const s = (label: string, area: AreaSlug, placeId: string): Spot => ({ label, area, placeId });
const p = (handle: string, slug: string, name: string, ...spots: Spot[]): PlaceInfo => ({ handle, slug, name, spots });

export const PLACES: PlaceInfo[] = [
  p("lorenzos.pizzeria", "lorenzos", "Lorenzo's", s("South Charlotte", "ballantyne-south-charlotte", "ChIJc83zlcOCVogR4C-JTh1GGjk")),
  p("luigispizzasteelecreek", "luigis", "Luigi's", s("Steele Creek", "steele-creek", "ChIJ08D03IaQVogRGgNo1JGYH7Y")),
  p("houseofpizzacharlotte", "house-of-pizza", "House of Pizza", s("Central Avenue", "east-charlotte", "ChIJFbMjH4ofVIgROeAYZYVBHCk")),
  p("richies_italian_bistro", "richies-italian-bistro", "Richie's Italian Bistro", s("Rock Hill", "fort-mill-rock-hill", "ChIJm8smrb6FVogR1ZENA3LEg8U")),
  p("mariosandtonys", "tonys-pizza", "Tony's Pizza",
    s("University City", "university-city", "ChIJlQDhRMkdVIgR9QKFt4yLr8k"), s("Galleria", "matthews-mint-hill", "ChIJ0y3skkUhVIgRt2MHO5bz4O4"),
    s("Ballantyne", "ballantyne-south-charlotte", "ChIJrz2I_iedVogRyFt7BGrp-zw"), s("Huntersville", "lake-norman", "ChIJ8eY4KFqmVogRnHCqx0ISUU0")),
  p("ziocharlotte", "zio", "Zio", s("Myers Park", "elizabeth-myers-park", "ChIJ20julumfVogRGXlDSIB-zJY")),
  p("sianospizzapasta", "sianos", "Siano's", s("Waxhaw", "union-county", "ChIJ1SgZRAArVIgRdaZFuPOT4Mk")),
  p("salspizzafactory", "sals-pizza-factory", "Sal's Pizza Factory", s("Monroe Road", "east-charlotte", "ChIJr_v3XgghVIgRIQpiZF_W5Rw")),
  p("luisas_pizzeria", "luisas", "Luisa's", s("Montford", "southpark", "ChIJlwHK0VOeVogRLByGWOS4AA8")),
  p("bennypennellos", "benny-pennellos", "Benny Pennello's", s("NoDa", "noda-plaza", "ChIJM-G0mtgfVIgR8l_LgMl7wt0")),
  p("kingoffirepizza", "king-of-fire", "King of Fire", s("Uptown", "uptown", "ChIJOdldb8ShVogReYRtvwhIcPQ")),
  p("slice_house_pizza", "slice-house", "Slice House", s("Huntersville", "lake-norman", "ChIJEYGLmGioVogRyYaRbANOnEk")),
  p("tonycinthepizzaking", "tony-cin", "Tony Cin the Pizza King", s("Waxhaw", "union-county", "ChIJreLFXTArVIgRa3LVs3XxqRs")),
  p("miafamigliapizzeria", "mia-famiglia", "Mia Famiglia", s("Indian Trail", "union-county", "ChIJBeeNLa0kVIgR-7LWdhjtE-E")),
  p("antiochpizzashopmatthewsnc", "antioch-pizza-shop", "Antioch Pizza Shop", s("Matthews", "matthews-mint-hill", "ChIJWWo-m1YjVIgRWjhz_BeJSAY")),
  p("vitospizzaclt", "vitos", "Vito's", s("Fort Mill", "fort-mill-rock-hill", "ChIJsZK9SWCbVogRdOvZgfvsvf8")),
  p("emiliospizzakitchen", "emilios", "Emilio's", s("Fort Mill", "fort-mill-rock-hill", "ChIJRwpxZDOFVogRDB5fcoeYONc"), s("Tega Cay", "fort-mill-rock-hill", "ChIJiy52awCRVogRVjAg0FYxmxs")),
  p("saludcerveceria", "salud-cerveceria", "Salud Cerveceria", s("NoDa", "noda-plaza", "ChIJbSonG9ofVIgRk1EtkCrc3cg")),
  p("pizzeriaomaggio", "pizzeria-omaggio", "Pizzeria Omaggio", s("Midtown", "elizabeth-myers-park", "ChIJDVPLeIufVogR0FAmc-tdvgo")),
  p("pizzeriasapienzaclt", "pizzeria-sapienza", "Pizzeria Sapienza", s("Uptown", "uptown", "ChIJ29ff_tKhVogRuJv0PTtOpfE")),
  p("carmellaspizzagrill", "carmellas", "Carmella's", s("Montford", "southpark", "ChIJoxHjGFSeVogRbmMsoZlX_Bc"), s("South Tryon", "steele-creek", "ChIJ-wbY6WSZVogRTm5Q2Uoe5I8")),
  p("pieintheskyp", "pie-in-the-sky", "Pie in the Sky", s("Uptown", "uptown", "ChIJo1KX3i6gVogRQI-5i5mmu_E")),
  p("gravitypizzaclt", "gravity-pizza", "Gravity Pizza", s("Camp North End", "noda-plaza", "ChIJNfu3w5ehVogRcWBf679Y6-U")),
  p("pureontheplaza", "pure-pizza", "Pure Pizza", s("The Plaza", "noda-plaza", "ChIJrw81oiSgVogRnAKuGLYUmhA")),
  p("mamaricottas", "mama-ricottas", "Mama Ricotta's", s("Midtown", "elizabeth-myers-park", "ChIJbT-Vu42fVogRZIIqgTiyxw0")),
  p("rosariospizzanc", "rosarios", "Rosario's", s("Concord", "concord-kannapolis", "ChIJGXGqvBoFVIgRE5m451cYwPU")),
  p("bigguyspizzanc", "big-guys", "Big Guy's", s("Mint Hill", "matthews-mint-hill", "ChIJffKUCugiVIgRY61FMybxeeg")),
  p("johnnytomatoespizza", "johnny-tomatoes", "Johnny Tomatoes Pizza", s("Monroe", "union-county", "ChIJhUmQMEYlVIgR6-rXOHCYcSw")),
  p("librettospizzeria", "librettos", "Libretto's", s("Ballantyne", "ballantyne-south-charlotte", "ChIJWSlTbS-dVogRnGPY1CFU7fs")),
  p("novanta90pizzerialkn", "novanta-90", "Novanta 90", s("Mooresville", "lake-norman", "ChIJD14yXgirVogRRtr4rlEbM2Q")),
  p("alinopizzeria", "alino-pizzeria", "Alino Pizzeria", s("Mooresville", "lake-norman", "ChIJ-fq0Y1pVUYgRevtyXYrRSog")),
  p("giacomos_restaurantclt", "giacomos", "Giacomo's", s("University City", "university-city", "ChIJAzhbJWkcVIgROaLOXECdNQI")),
  p("osterialucaclt", "osteria-luca", "Osteria LuCa", s("Park Road", "southpark", "ChIJV-ZxiW6fVogRgUQhv-kqtjQ")),
  p("theshop.zambies", "zambies", "Zambies", s("NoDa", "noda-plaza", "ChIJ_dyj9MgfVIgRS8fDvXP0wtY")),
  p("portofinosus", "portofinos", "Portofino's",
    s("Park Road", "southpark", "ChIJPYHlQFmeVogRBJJzoWAnLUE"), s("Uptown", "uptown", "ChIJj2VZDAChVogR12GZb0OXAEs"),
    s("Eastway", "east-charlotte", "ChIJIWdfwiAgVIgRhH85i4vWkZE"), s("Arboretum", "ballantyne-south-charlotte", "ChIJhyH6sBEnVIgRUmes5lfjPU0")),
  p("iniziopizza", "inizio", "Inizio", s("Providence Road", "ballantyne-south-charlotte", "ChIJpXlYR8wnVIgRM3bUB0wQU8Y"), s("Dilworth", "south-end-dilworth", "ChIJ0wIGo5-fVogRZ-f9Tr2qfhk")),
  p("empirepizzagram", "empire-pizza", "Empire Pizza", s("Mint Hill", "matthews-mint-hill", "ChIJWxiJANwjVIgRaRm0xvOLABM"), s("Fort Mill", "fort-mill-rock-hill", "ChIJF-JSZkCFVogRgE_sdmq9KQE")),
  p("brooklyn_pizza_parlor_colony", "brooklyn-pizza-parlor", "Brooklyn Pizza Parlor", s("Colony Road", "ballantyne-south-charlotte", "ChIJfYSzZGAnVIgRK7xbsoVPW7U")),
  p("maolaskitchen", "maolas", "Maola's", s("Cornelius", "lake-norman", "ChIJkTi10NWrVogR5J4d0dECsIo")),
  p("zepeddies", "zepeddies", "Zepeddie's", s("Nations Crossing", "south-end-dilworth", "ChIJUSgmc2KfVogRZyeWRdkAmSk")),
  p("stagioni_clt", "stagioni", "Stagioni", s("Myers Park", "elizabeth-myers-park", "ChIJ6wrqOumfVogRmv3SKVJG2QI")),
  p("fatguyandapie", "fat-guy-ny-pizza", "Fat Guy NY Pizza", s("Davidson", "lake-norman", "ChIJ-6uzj--rVogRk5OBl2gPwfw")),
  p("intermezzo_pizzeria", "intermezzo", "Intermezzo", s("Elizabeth", "elizabeth-myers-park", "ChIJxeJfrhygVogR2lnueSshqwk")),
  p("birdpizzeria", "bird-pizzeria", "Bird Pizzeria", s("Optimist Park", "noda-plaza", "ChIJ45uVq9ShVogRs4bhLjzBp3U")),
  p("bisontepizzaco", "bisonte", "Bisonte", s("Uptown", "uptown", "ChIJP-LlKzKgVogR3AE5v-cOlNI"), s("Matthews", "matthews-mint-hill", "ChIJdRoi4MklVIgRWJOrJ9bndBQ"), s("Ardrey Kell", "ballantyne-south-charlotte", "ChIJgZ19XiApVIgRkeVeeqAmdd8")),
  p("singasfamouspizzas", "singas-famous-pizzas", "Singas Famous Pizzas", s("Monroe Road", "east-charlotte", "ChIJh2KSBVEhVIgRk_QAlAmkduA")),
  p("finalepizza", "finale-pizza", "Finale Pizza", s("Ballantyne", "ballantyne-south-charlotte", "ChIJ3YsEkzCDVogRbBZvM_FHV3w")),
  p("hawthornespizza", "hawthornes", "Hawthorne's",
    s("7th Street", "elizabeth-myers-park", "ChIJN_PLjPefVogROPRYL8IczZE"), s("South End", "south-end-dilworth", "ChIJyTx5SWKfVogRP6ywUWKd4A0"),
    s("Highland Creek", "university-city", "ChIJBy7srD4dVIgRM5qdm0I2l7s"), s("Meridian Place", "east-charlotte", "ChIJ3YbFza8hVIgRPvsKQkMFNmU")),
  p("eatmariospizza", "marios-pizza", "Mario's Italian Restaurant", s("Matthews", "matthews-mint-hill", "ChIJVSgpmIgmVIgR99kqLLdleWI")),
  p("thecrustpizzaclt", "the-crust", "The Crust", s("Park Towne Village", "southpark", "ChIJTaV-uUyfVogRMaiNROUqu9Q"), s("Promenade on Providence", "ballantyne-south-charlotte", "ChIJO0bKAIMnVIgRoUCd23FIPPU")),
  p("kritophers", "kristophers", "Kristophers", s("Matthews", "matthews-mint-hill", "ChIJz2GolAEkVIgROZLNMRxkhS4")),
  p("exchangepizzadepot", "exchange-pizza-depot", "Exchange Pizza Depot",
    s("Matthews", "matthews-mint-hill", "ChIJ40CpiLElVIgR5fx2JG7_gnM"), s("NoDa", "noda-plaza", "ChIJa61ZxW-hVogRR64IZJAdCzI"), s("Monroe", "union-county", "ChIJU2dSbNwxVIgR--3p2B3uhXk")),
  p("cornercrustpizzeria", "corner-crust", "Corner Crust", s("Cornelius", "lake-norman", "ChIJs74-6GCrVogRtCSJavevy1Y"), s("Kannapolis", "concord-kannapolis", "ChIJCWgafYwJVIgR1JLZRE3nEO0")),
  p("pie_zaa", "pie-zaa", "PIE.ZAA", s("South End", "south-end-dilworth", "ChIJCY-0yyKfVogRmJqi_fBex_k")),
  p("brixxpizza", "brixx-pizza", "Brixx Pizza", s("Dilworth", "south-end-dilworth", "ChIJ82yB25mfVogR6qNW-BxJA_A"), s("Rea Road", "ballantyne-south-charlotte", "ChIJI2vT6gMoVIgRDiJaxq9xAqE"), s("Fairview Road", "southpark", "ChIJyTZfvqAgVIgR2CeVWgOGPVA")),
  p("due_amici_pizzeria", "due-amici", "Due Amici", s("Highland Creek", "university-city", "ChIJV2Nd3j8dVIgR8ehqoKUmqSQ")),
  p("mamaspizzahuntersville", "mamas-pizza-huntersville", "Mama's Pizza Huntersville", s("Huntersville", "lake-norman", "ChIJV2v9xG-oVogRmQ8N2dKNPs8")),
  p("eatpizzababy", "pizza-baby", "Pizza Baby", s("Elizabeth", "elizabeth-myers-park", "ChIJX5lIOvKfVogRpKYnJhOvLrE"), s("Thrift Road", "uptown", "ChIJR0QkGyChVogRrULjgYK68O0")),
  p("genodspizza", "geno-ds", "Geno D's", s("Uptown", "uptown", "ChIJdRvdgimhVogR1u5gt5WZXmI")),
  p("millstone_pizzaandtap", "millstone", "Millstone", s("Rock Hill", "fort-mill-rock-hill", "ChIJ8RF8C1aIVogROZ9Q0f19tTc")),
  p("jamzpizzeria", "jamz-pizzeria", "Jamz Pizzeria", s("Monroe", "union-county", "ChIJyy_0EqExVIgR0XN8CfoQmSY")),
  p("queenssouth", "queens-south", "Queens South", s("Waxhaw", "union-county", "ChIJC6r9c0ErVIgRjwy9rq9eeKU")),
  p("brooklynsouthpizzeria", "brooklyn-south", "Brooklyn South", s("Cornelius", "lake-norman", "ChIJ-Q6AYVGpVogRbmkEth-iPLQ")),
];

/** The same restaurant entered twice. Both names open one page. */
const SAME: Record<string, string> = { cornercrust: "cornercrustpizzeria" };

export const placeByHandle = (h: string) => PLACES.find((x) => x.handle === (SAME[h] ?? h)) ?? null;
export const placeBySlug = (slug: string) => PLACES.find((x) => x.slug === slug) ?? null;
export const placesIn = (area: AreaSlug) => PLACES.filter((x) => x.spots.some((y) => y.area === area));

export function mapsUrl(place: PlaceInfo, spot?: Spot): string {
  const q = encodeURIComponent(`${place.name} ${spot ? spot.label : "pizza Charlotte NC"}`);
  return `https://www.google.com/maps/search/?api=1&query=${q}${spot ? `&query_place_id=${spot.placeId}` : ""}`;
}
