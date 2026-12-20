import type { ModuleManifest } from "@/app/ai-cleared/engine/types";
import { FLUENT_MODULE_101 } from "./module101";
import { FLUENT_MODULE_102 } from "./module102";
import { FLUENT_MODULE_103 } from "./module103";
import { FLUENT_MODULE_104 } from "./module104";
import { FLUENT_MODULE_105 } from "./module105";
import { FLUENT_MODULE_201 } from "./module201";
import { FLUENT_MODULE_202 } from "./module202";
import { FLUENT_MODULE_203 } from "./module203";
import { FLUENT_MODULE_204 } from "./module204";
import { FLUENT_MODULE_205 } from "./module205";
import { FLUENT_MODULE_211 } from "./module211";
import { FLUENT_MODULE_212 } from "./module212";
import { FLUENT_MODULE_208 } from "./module208";
import { FLUENT_MODULE_206 } from "./module206";
import { FLUENT_MODULE_207 } from "./module207";
import { FLUENT_MODULE_209 } from "./module209";
import { FLUENT_MODULE_210 } from "./module210";
import { FLUENT_MODULE_301 } from "./module301";
import { FLUENT_MODULE_302 } from "./module302";
import { FLUENT_MODULE_303 } from "./module303";
import { FLUENT_MODULE_304 } from "./module304";
import { FLUENT_MODULE_305 } from "./module305";
import { FLUENT_MODULE_306 } from "./module306";
import { FLUENT_MODULE_307 } from "./module307";
import { FLUENT_MODULE_308 } from "./module308";
import { FLUENT_MODULE_309 } from "./module309";
import { FLUENT_MODULE_310 } from "./module310";
import { FLUENT_MODULE_311 } from "./module311";
import { FLUENT_MODULE_312 } from "./module312";
import { FLUENT_MODULE_313 } from "./module313";
import { FLUENT_MODULE_314 } from "./module314";
import { FLUENT_MODULE_316 } from "./module316";
import { FLUENT_MODULE_315 } from "./module315";
import { FLUENT_MODULE_317 } from "./module317";
import { FLUENT_MODULE_318 } from "./module318";
import { FLUENT_MODULE_319 } from "./module319";
import { FLUENT_MODULE_320 } from "./module320";
import { FLUENT_MODULE_321 } from "./module321";
import { FLUENT_MODULE_322 } from "./module322";
import { FLUENT_MODULE_323 } from "./module323";
import { FLUENT_MODULE_324 } from "./module324";
import { FLUENT_MODULE_325 } from "./module325";
import { FLUENT_MODULE_326 } from "./module326";
import { FLUENT_MODULE_327 } from "./module327";
import { FLUENT_MODULE_328 } from "./module328";
import { FLUENT_MODULE_329 } from "./module329";
import { FLUENT_MODULE_330 } from "./module330";
import { FLUENT_MODULE_331 } from "./module331";
import { FLUENT_MODULE_332 } from "./module332";
import { FLUENT_MODULE_333 } from "./module333";
import { FLUENT_MODULE_334 } from "./module334";
import { FLUENT_MODULE_335 } from "./module335";
import { FLUENT_MODULE_336 } from "./module336";
import { FLUENT_MODULE_337 } from "./module337";
import { FLUENT_MODULE_338 } from "./module338";
import { FLUENT_MODULE_339 } from "./module339";
import { FLUENT_MODULE_340 } from "./module340";
import { FLUENT_MODULE_341 } from "./module341";
import { FLUENT_MODULE_343 } from "./module343";
import { FLUENT_MODULE_342 } from "./module342";
import { FLUENT_MODULE_344 } from "./module344";
import { FLUENT_MODULE_345 } from "./module345";
import { FLUENT_MODULE_346 } from "./module346";
import { FLUENT_MODULE_347 } from "./module347";
import { FLUENT_MODULE_348 } from "./module348";
import { FLUENT_MODULE_349 } from "./module349";
import { FLUENT_MODULE_350 } from "./module350";
import { FLUENT_MODULE_351 } from "./module351";
import { FLUENT_MODULE_352 } from "./module352";
import { FLUENT_MODULE_353 } from "./module353";
import { FLUENT_MODULE_354 } from "./module354";
import { FLUENT_MODULE_355 } from "./module355";
import { FLUENT_MODULE_401 } from "./module401";

/* AI Fluent edition 2: every library module that has a manifest, by its
 * number. A module goes in here in the same change that marks it available
 * in the catalogue (library/catalogue.ts); a test keeps the two in step. */
export const LIBRARY_MANIFESTS: Readonly<Partial<Record<number, ModuleManifest>>> = {
  101: FLUENT_MODULE_101,
  102: FLUENT_MODULE_102,
  103: FLUENT_MODULE_103,
  104: FLUENT_MODULE_104,
  105: FLUENT_MODULE_105,
  201: FLUENT_MODULE_201,
  202: FLUENT_MODULE_202,
  203: FLUENT_MODULE_203,
  204: FLUENT_MODULE_204,
  205: FLUENT_MODULE_205,
  206: FLUENT_MODULE_206,
  211: FLUENT_MODULE_211,
  212: FLUENT_MODULE_212,
  207: FLUENT_MODULE_207,
  208: FLUENT_MODULE_208,
  209: FLUENT_MODULE_209,
  210: FLUENT_MODULE_210,
  301: FLUENT_MODULE_301,
  302: FLUENT_MODULE_302,
  303: FLUENT_MODULE_303,
  304: FLUENT_MODULE_304,
  305: FLUENT_MODULE_305,
  306: FLUENT_MODULE_306,
  307: FLUENT_MODULE_307,
  308: FLUENT_MODULE_308,
  309: FLUENT_MODULE_309,
  310: FLUENT_MODULE_310,
  311: FLUENT_MODULE_311,
  312: FLUENT_MODULE_312,
  313: FLUENT_MODULE_313,
  314: FLUENT_MODULE_314,
  316: FLUENT_MODULE_316,
  315: FLUENT_MODULE_315,
  317: FLUENT_MODULE_317,
  318: FLUENT_MODULE_318,
  319: FLUENT_MODULE_319,
  320: FLUENT_MODULE_320,
  321: FLUENT_MODULE_321,
  322: FLUENT_MODULE_322,
  323: FLUENT_MODULE_323,
  324: FLUENT_MODULE_324,
  325: FLUENT_MODULE_325,
  326: FLUENT_MODULE_326,
  327: FLUENT_MODULE_327,
  328: FLUENT_MODULE_328,
  329: FLUENT_MODULE_329,
  330: FLUENT_MODULE_330,
  331: FLUENT_MODULE_331,
  332: FLUENT_MODULE_332,
  333: FLUENT_MODULE_333,
  334: FLUENT_MODULE_334,
  335: FLUENT_MODULE_335,
  336: FLUENT_MODULE_336,
  337: FLUENT_MODULE_337,
  338: FLUENT_MODULE_338,
  339: FLUENT_MODULE_339,
  340: FLUENT_MODULE_340,
  341: FLUENT_MODULE_341,
  343: FLUENT_MODULE_343,
  342: FLUENT_MODULE_342,
  344: FLUENT_MODULE_344,
  345: FLUENT_MODULE_345,
  346: FLUENT_MODULE_346,
  347: FLUENT_MODULE_347,
  348: FLUENT_MODULE_348,
  349: FLUENT_MODULE_349,
  350: FLUENT_MODULE_350,
  351: FLUENT_MODULE_351,
  352: FLUENT_MODULE_352,
  353: FLUENT_MODULE_353,
  354: FLUENT_MODULE_354,
  355: FLUENT_MODULE_355,
  401: FLUENT_MODULE_401,
};
