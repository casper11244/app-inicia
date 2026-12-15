package org.iinicia.campus

import android.os.Bundle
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
            MaterialTheme {
                Surface(Modifier.fillMaxSize()) { Campus() }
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
            Modifier.verticalScroll(rememberScrollState()).padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text("Mi Campus IINICIA", style = MaterialTheme.typography.headlineMedium)
            if (error.isNotEmpty()) Text(error, color = MaterialTheme.colorScheme.error)
            if (token == null) {
                OutlinedTextField(email, { email = it }, label = { Text("Correo") }, singleLine = true)
                OutlinedTextField(
                    password, { password = it }, label = { Text("Contraseña") },
                    singleLine = true, visualTransformation = PasswordVisualTransformation()
                )
                Button(enabled = !busy && email.isNotBlank() && password.length >= 12, onClick = {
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
                        Button(onClick = { selected = item }) { Text(item.getString("title")) }
                    }
                } else {
                    Text(course.getString("title"), style = MaterialTheme.typography.titleLarge)
                    Text(course.optString("description"))
                    Button(onClick = { selected = null }) { Text("Volver a mis cursos") }
                }
                Button(onClick = {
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
        val connection = URL("http://10.0.2.2:3001/" + path).openConnection() as HttpURLConnection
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
