package expo.modules.notificationlistener

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/**
 * Fila de notificações de bancos, guardada no próprio aparelho para sobreviver com o app fechado.
 * Só entram pacotes da lista permitida; todo o resto é descartado antes de ser guardado.
 */
object CaptureStore {
  private const val PREFS = "lastro_notification_capture"
  private const val KEY_ALLOWED = "allowed"
  private const val KEY_QUEUE = "queue"
  private const val MAX_QUEUE = 500
  private val lock = Any()

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun setAllowed(context: Context, packages: List<String>) = synchronized(lock) {
    prefs(context).edit().putStringSet(KEY_ALLOWED, packages.toSet()).apply()
  }

  fun isAllowed(context: Context, packageName: String): Boolean =
    prefs(context).getStringSet(KEY_ALLOWED, emptySet())?.contains(packageName) == true

  fun add(context: Context, packageName: String, title: String, text: String, postedAt: Long) = synchronized(lock) {
    val queue = JSONArray(prefs(context).getString(KEY_QUEUE, "[]"))
    queue.put(
      JSONObject()
        .put("packageName", packageName)
        .put("title", title)
        .put("text", text)
        .put("postedAt", postedAt)
    )
    val trimmed = JSONArray()
    val start = maxOf(0, queue.length() - MAX_QUEUE)
    for (i in start until queue.length()) trimmed.put(queue.get(i))
    prefs(context).edit().putString(KEY_QUEUE, trimmed.toString()).apply()
  }

  /** Devolve tudo o que está na fila e a esvazia, de uma vez. */
  fun drain(context: Context): List<Map<String, Any>> = synchronized(lock) {
    val queue = JSONArray(prefs(context).getString(KEY_QUEUE, "[]"))
    prefs(context).edit().putString(KEY_QUEUE, "[]").apply()
    (0 until queue.length()).map { i ->
      val o = queue.getJSONObject(i)
      mapOf(
        "packageName" to o.getString("packageName"),
        "title" to o.optString("title"),
        "text" to o.optString("text"),
        "postedAt" to o.getLong("postedAt"),
      )
    }
  }
}
