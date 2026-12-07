const { withAppBuildGradle } = require('expo/config-plugins');

/**
 * Ensures Android CMake/Ninja object paths stay below Windows MAX_PATH (260 chars)
 * when building React Native New Architecture autolinked codegen targets.
 */
function withWindowsCmakePath(config) {
  return withAppBuildGradle(config, (mod) => {
    let contents = mod.modResults.contents;

    if (!contents.includes('CMAKE_OBJECT_PATH_MAX=240')) {
      contents = contents.replace(
        /(buildConfigField\s+"String",\s+"REACT_NATIVE_RELEASE_LEVEL"[^\n]*\n)/,
        `$1\n        externalNativeBuild {\n            cmake {\n                arguments "-DCMAKE_OBJECT_PATH_MAX=240"\n            }\n        }\n`
      );
    }

    if (!contents.includes('buildStagingDirectory file("../../../.cxx")')) {
      contents = contents.replace(
        /(signingConfigs\s*\{)/,
        `externalNativeBuild {\n        cmake {\n            buildStagingDirectory file("../../../.cxx")\n        }\n    }\n    $1`
      );
    }

    mod.modResults.contents = contents;
    return mod;
  });
}

module.exports = withWindowsCmakePath;

