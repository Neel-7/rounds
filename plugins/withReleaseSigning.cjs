const { withAppBuildGradle } = require('expo/config-plugins');

const start = '// @generated begin rounds-release-signing';
const end = '// @generated end rounds-release-signing';
const signing = `
${start}
def roundsSigningKeys = [
    'ROUNDS_KEYSTORE_PATH', 'ROUNDS_KEYSTORE_PASSWORD',
    'ROUNDS_KEY_ALIAS', 'ROUNDS_KEY_PASSWORD'
]
def roundsHasSigning = roundsSigningKeys.every { System.getenv(it) }
if (roundsHasSigning) {
    android.signingConfigs {
        roundsRelease {
            storeFile file(System.getenv('ROUNDS_KEYSTORE_PATH'))
            storePassword System.getenv('ROUNDS_KEYSTORE_PASSWORD')
            keyAlias System.getenv('ROUNDS_KEY_ALIAS')
            keyPassword System.getenv('ROUNDS_KEY_PASSWORD')
        }
    }
}
// Never fall back to Expo's generated debug key for a release build.
android.buildTypes.release.signingConfig = roundsHasSigning ? android.signingConfigs.roundsRelease : null
gradle.taskGraph.whenReady { graph ->
    def releasing = graph.allTasks.any {
        it.project == project && it.name in ['assembleRelease', 'bundleRelease', 'packageRelease']
    }
    if (releasing && !roundsHasSigning) {
        throw new GradleException('Release signing is missing. See docs/release-guide.md.')
    }
}
${end}
`;

function configure(contents) {
  const old = new RegExp('\\n?' + start + '[\\s\\S]*?' + end + '\\n?', 'g');
  return contents.replace(old, '').trimEnd() + '\n' + signing;
}

module.exports = (config) =>
  withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== 'groovy') throw new Error('Rounds release signing expects Groovy.');
    mod.modResults.contents = configure(mod.modResults.contents);
    return mod;
  });
module.exports.configure = configure;
