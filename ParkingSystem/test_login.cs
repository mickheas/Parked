using System;
using System.Net.Http;
using System.Text;

class Program {
    static void Main() {
        var handler = new HttpClientHandler();
        handler.ServerCertificateCustomValidationCallback = (sender, cert, chain, sslPolicyErrors) => true;
        var client = new HttpClient(handler);
        var content = new StringContent(\"{\\\"email\\\":\\\"mikyasabebe76@gmail.com\\\",\\\"password\\\":\\\"Admin_Parked123!\\\"}\", Encoding.UTF8, \"application/json\");
        var response = client.PostAsync(\"https://localhost:7095/api/Auth/login-admin\", content).Result;
        var resBody = response.Content.ReadAsStringAsync().Result;
        Console.WriteLine($\"Status: {(int)response.StatusCode}\");
        Console.WriteLine($\"Body: {resBody}\");
    }
}
