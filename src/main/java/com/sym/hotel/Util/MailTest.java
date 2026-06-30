package com.sym.hotel.util;

import javax.mail.Message;
import javax.mail.MessagingException;
import javax.mail.Session;
import javax.mail.Transport;
import javax.mail.internet.InternetAddress;
import javax.mail.internet.MimeMessage;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.List;
import java.util.Properties;
import java.util.Random;

public class MailTest {
    public static String sendMail(String to) throws MessagingException, IOException {
        Properties props = new Properties();
        try (InputStream in = Files.newInputStream(Paths.get("src/main/resources/static/mail.properties"))) {
            props.load(in);
        }

        List<String> lines = Files.readAllLines(Paths.get("src/main/resources/static/message.txt"), StandardCharsets.UTF_8);
        String from = lines.get(0);
        String subject = lines.get(2);

        StringBuilder builder = new StringBuilder();
        String code = null;
        Random random = new Random();
        for (int i = 3; i < lines.size(); i++) {
            builder.append(lines.get(i));
            if (i == 5) {
                code = String.valueOf(random.nextInt(100000) + 100000);
                builder.append(code);
            }
            builder.append("\n");
        }

        String password = "chenYIshu123";

        Session mailSession = Session.getDefaultInstance(props);
        MimeMessage message = new MimeMessage(mailSession);
        message.setFrom(new InternetAddress(from));
        message.setRecipient(Message.RecipientType.TO, new InternetAddress(to));
        message.setSubject(subject);
        message.setText(builder.toString());

        Transport transport = mailSession.getTransport();
        transport.connect(from, password);
        transport.sendMessage(message, message.getRecipients(Message.RecipientType.TO));
        return code;
    }
}
