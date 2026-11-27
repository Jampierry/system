package expo.modules.notificationlistener

import android.content.Intent
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class NotificationListenerModule : Module() {
  private val context
    get() = requireNotNull(appContext.reactContext) { "React context indisponível" }

  override fun definition() = ModuleDefinition {
    Name("NotificationListener")

    // O usuário já liberou o acesso a notificações para este app?
    Function("isEnabled") {
      NotificationManagerCompat.getEnabledListenerPackages(context).contains(context.packageName)
    }

    // Abre a tela do sistema onde o acesso é liberado ou removido.
    Function("openSettings") {
      val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    // Lista de pacotes de bancos. Qualquer outro pacote é descartado no serviço.
    Function("setAllowedPackages") { packages: List<String> ->
      CaptureStore.setAllowed(context, packages)
    }

    AsyncFunction("drainQueue") {
      CaptureStore.drain(context)
    }
  }
}
