package app.roundsdial.documents

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import expo.modules.kotlin.activityresult.AppContextActivityResultContract
import expo.modules.kotlin.activityresult.AppContextActivityResultLauncher
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream

// Request access to a single document. Only the suggested name goes through
// the activity result registry, never the user's games or a filesystem path.
private class DocumentPicker : AppContextActivityResultContract<String, Uri?> {
  override fun createIntent(context: Context, input: String): Intent {
    val save = input.isNotEmpty()
    return Intent(if (save) Intent.ACTION_CREATE_DOCUMENT else Intent.ACTION_OPEN_DOCUMENT).apply {
      addCategory(Intent.CATEGORY_OPENABLE)
      type = if (save) "application/json" else "*/*"
      if (save) putExtra(Intent.EXTRA_TITLE, input)
    }
  }

  override fun parseResult(input: String, resultCode: Int, intent: Intent?): Uri? =
    if (resultCode == Activity.RESULT_OK) intent?.data else null
}

class RoundsDocumentsModule : Module() {
  private val resolver get() = requireNotNull(appContext.reactContext).contentResolver

  // A provider may not advertise a size. Bound the actual stream as well.
  private fun read(uri: Uri, limit: Int): ByteArray {
    require(uri.scheme == "content")
    return requireNotNull(resolver.openInputStream(uri)).use { stream ->
      val result = ByteArrayOutputStream()
      val buffer = ByteArray(8192)
      while (true) {
        val count = stream.read(buffer)
        if (count == -1) break
        require(result.size() + count <= limit) { "File too large" }
        result.write(buffer, 0, count)
      }
      result.toByteArray()
    }
  }

  override fun definition() = ModuleDefinition {
    Name("RoundsDocuments")

    lateinit var picker: AppContextActivityResultLauncher<String, Uri?>
    RegisterActivityContracts {
      picker = registerForActivityResult(DocumentPicker())
    }

    AsyncFunction("save") Coroutine { name: String, text: String ->
      val uri = picker.launch(name) ?: return@Coroutine false
      withContext(Dispatchers.IO) {
        require(uri.scheme == "content")
        val bytes = text.toByteArray(Charsets.UTF_8)
        requireNotNull(resolver.openOutputStream(uri, "wt")).use { it.write(bytes) }
        // Only report success after reading the saved file back.
        check(bytes.contentEquals(read(uri, bytes.size)))
        true
      }
    }

    AsyncFunction("open") Coroutine { limit: Int ->
      val uri = picker.launch("") ?: return@Coroutine null
      withContext(Dispatchers.IO) {
        read(uri, limit).decodeToString(throwOnInvalidSequence = true)
      }
    }
  }
}
