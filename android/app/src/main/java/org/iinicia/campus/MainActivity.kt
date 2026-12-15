package org.iinicia.campus

import android.os.Bundle
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

class MainActivity : ComponentActivity() {
    private val requests = Executors.newSingleThreadExecutor()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            val preferences = remember { getSharedPreferences("appearance", MODE_PRIVATE) }
            var dark by remember { mutableStateOf(preferences.getBoolean("dark", true)) }
            var glow by remember { mutableStateOf(preferences.getBoolean("glow", true)) }
            var palette by remember { mutableIntStateOf(preferences.getInt("accent", 0)) }
            var settings by remember { mutableStateOf(false) }
            val accent = if (dark) listOf(Color(0xFF52F5DC), Color(0xFFC5A0FF), Color(0xFFFF8BCE))[palette]
                         else listOf(Color(0xFF00695D), Color(0xFF6835B0), Color(0xFFAA125E))[palette]
            val colors = if (dark) darkColorScheme(primary = accent, onPrimary = Color(0xFF071124),
                background = Color(0xFF080C19), surface = Color(0xFF131C33), onSurface = Color(0xFFF4F6FF))
                else lightColorScheme(primary = accent, background = Color(0xFFF3F6FB))
            MaterialTheme(colorScheme = colors) {
                val gradient = Brush.linearGradient(listOf(
                    if (glow) accent.copy(alpha = .19f) else Color.Transparent,
                    Color.Transparent,
                    if (glow) Color(0x30996BFF) else Color.Transparent
                ))
                Column(Modifier.fillMaxSize().background(colors.background).background(gradient)
                    .safeDrawingPadding().verticalScroll(rememberScrollState()).padding(22.dp),
                    verticalArrangement = Arrangement.spacedBy(18.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                        Text("∞  IINICIA", color = accent, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                        TextButton(onClick = { settings = !settings }) { Text(if (settings) "Listo" else "Apariencia") }
                    }
                    if (settings) {
                        Card(Modifier.fillMaxWidth()) {
                            Column(Modifier.padding(16.dp)) {
                                Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                                    Text("Modo nocturno", Modifier.weight(1f))
                                    Switch(dark, { dark = it; preferences.edit().putBoolean("dark", it).apply() })
                                }
                                Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                                    Text("Brillo neón", Modifier.weight(1f))
                                    Switch(glow, { glow = it; preferences.edit().putBoolean("glow", it).apply() })
                                }
                                listOf("Turquesa", "Violeta", "Rosa").forEachIndexed { index, title ->
                                    TextButton(onClick = { palette = index; preferences.edit().putInt("accent", index).apply() }) {
                                        Text(if (palette == index) "✓  $title" else title)
                                    }
                                }
                            }
                        }
                    }
                    Surface(Modifier.fillMaxWidth(), shape = RoundedCornerShape(26.dp), color = colors.surface) { Campus() }
                }
            }
        }
    }

    override fun onDestroy() {
        requests.shutdownNow()
        super.onDestroy()
    }

    @Composable
    private fun Campus() {
        var email by remember { mutableStateOf("") }
        var password by remember { mutableStateOf("") }
        var token by remember { mutableStateOf<String?>(null) }
        var name by remember { mutableStateOf("") }
        var courses by remember { mutableStateOf(JSONArray()) }
        var selected by remember { mutableStateOf<JSONObject?>(null) }
        var error by remember { mutableStateOf("") }
        var busy by remember { mutableStateOf(false) }

        Column(
            Modifier.padding(22.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text("Mi Campus", style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold)
            if (error.isNotEmpty()) Text(error, color = MaterialTheme.colorScheme.error)
            if (token == null) {
                Text("Accede con tu cuenta institucional para consultar tus cursos.")
                OutlinedTextField(email, { email = it }, label = { Text("Correo") }, singleLine = true)
                OutlinedTextField(
                    password, { password = it }, label = { Text("Contraseña") },
                    singleLine = true, visualTransformation = PasswordVisualTransformation()
                )
                Button(modifier = Modifier.fillMaxWidth(), enabled = !busy && email.isNotBlank() && password.length >= 12, onClick = {
                    val input = JSONObject().put("email", email).put("password", password)
                    busy = true
                    error = ""
                    requests.execute {
                        val result = runCatching {
                            val login = JSONObject(request("login", body = input))
                            val session = login.getString("token")
                            val user = login.getJSONObject("user")
                            val items = JSONArray(request("courses", token = session))
                            Triple(session, user.getString("name"), items)
                        }
                        runOnUiThread {
                            busy = false
                            result.onSuccess { (session, username, items) ->
                                token = session
                                name = username
                                courses = items
                                password = ""
                            }.onFailure { error = it.localizedMessage ?: "No se pudo conectar al campus." }
                        }
                    }
                }) { Text(if (busy) "Conectando…" else "Iniciar sesión") }
            } else {
                Text("Hola, " + name)
                val course = selected
                if (course == null) {
                    Text("Mis cursos", style = MaterialTheme.typography.titleLarge)
                    if (courses.length() == 0) Text("No tienes cursos autorizados.")
                    for (index in 0 until courses.length()) {
                        val item = courses.getJSONObject(index)
                        Button(modifier = Modifier.fillMaxWidth(), onClick = { selected = item }) { Text(item.getString("title")) }
                    }
                } else {
                    Text(course.getString("title"), style = MaterialTheme.typography.titleLarge)
                    Text(course.optString("description"))
                    if (!course.isNull("url")) {
                        Button(enabled = !busy, onClick = {
                            val session = token
                            busy = true
                            requests.execute {
                                val result = runCatching {
                                    val path = "courses/" + course.getInt("id") + "/enter"
                                    val access = JSONObject(request(path, token = session, post = true))
                                    val uri = Uri.parse(access.getString("url"))
                                    require(uri.scheme == "https" || (uri.scheme == "http" && uri.host == "127.0.0.1"))
                                    uri
                                }
                                runOnUiThread {
                                    busy = false
                                    if (session == token) result.onSuccess {
                                        runCatching { startActivity(Intent(Intent.ACTION_VIEW, it)) }
                                            .onFailure { error = "Instala un navegador para abrir el aula." }
                                    }.onFailure { error = "No se pudo abrir Moodle. Vuelve a intentarlo." }
                                }
                            }
                        }) { Text("Abrir aula Moodle") }
                    }
                    OutlinedButton(onClick = { selected = null }) { Text("Volver a mis cursos") }
                }
                TextButton(onClick = {
                    val session = token
                    token = null
                    name = ""
                    courses = JSONArray()
                    selected = null
                    requests.execute { runCatching { request("logout", token = session, post = true) } }
                }) { Text("Cerrar sesión") }
            }
        }
    }

    private fun request(path: String, token: String? = null, body: JSONObject? = null, post: Boolean = body != null): String {
        val connection = URL(BuildConfig.API_URL + path).openConnection() as HttpURLConnection
        try {
            connection.connectTimeout = 8000
            connection.readTimeout = 8000
            connection.instanceFollowRedirects = false
            if (token != null) connection.setRequestProperty("Authorization", "Bearer " + token)
            if (post) connection.requestMethod = "POST"
            if (body != null) {
                connection.doOutput = true
                connection.setRequestProperty("Content-Type", "application/json")
                connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            }
            if (connection.responseCode !in 200..299) {
                val response = connection.errorStream?.bufferedReader()?.use { it.readText() }.orEmpty()
                val message = runCatching { JSONObject(response).optString("message") }.getOrDefault("")
                throw IllegalStateException(message.ifBlank { "El campus no pudo completar la solicitud." })
            }
            return connection.inputStream.bufferedReader().use { it.readText() }
        } finally {
            connection.disconnect()
        }
    }
}
