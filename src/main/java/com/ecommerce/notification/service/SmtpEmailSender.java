package com.ecommerce.notification.service;

import com.ecommerce.notification.config.MailProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Component;

import java.util.Properties;

@Slf4j
@Component
public class SmtpEmailSender implements EmailSender {

    private final MailProperties properties;
    private final JavaMailSenderImpl mailSender;

    public SmtpEmailSender(MailProperties properties) {
        this.properties = properties;
        this.mailSender = properties.smtpEnabled() ? build(properties) : null;
        if (mailSender == null) {
            log.warn("SMTP is not configured (MAIL_HOST is empty), emails will be written to the log instead");
        }
    }

    @Override
    public void send(EmailMessage message) {
        if (mailSender == null) {
            log.info("Email (log only) to={} subject=\"{}\"\n{}", message.to(), message.subject(), message.body());
            return;
        }
        SimpleMailMessage mail = new SimpleMailMessage();
        mail.setFrom(properties.from());
        mail.setTo(message.to());
        mail.setSubject(message.subject());
        mail.setText(message.body());
        mailSender.send(mail);
        log.info("Email sent to={} subject=\"{}\"", message.to(), message.subject());
    }

    private static JavaMailSenderImpl build(MailProperties properties) {
        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        sender.setHost(properties.host());
        sender.setPort(properties.port() == null ? 587 : properties.port());
        if (properties.username() != null && !properties.username().isBlank()) {
            sender.setUsername(properties.username());
            sender.setPassword(properties.password());
        }
        Properties props = sender.getJavaMailProperties();
        boolean auth = properties.username() != null && !properties.username().isBlank();
        props.put("mail.smtp.auth", String.valueOf(auth));
        props.put("mail.smtp.starttls.enable", String.valueOf(!Boolean.FALSE.equals(properties.starttls())));
        props.put("mail.smtp.connectiontimeout", "10000");
        props.put("mail.smtp.timeout", "10000");
        props.put("mail.smtp.writetimeout", "10000");
        sender.setDefaultEncoding("UTF-8");
        return sender;
    }
}
