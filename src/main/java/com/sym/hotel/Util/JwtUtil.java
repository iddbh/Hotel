package com.sym.hotel.util;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtBuilder;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.springframework.security.authentication.BadCredentialsException;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.util.Base64;
import java.util.Date;
import java.util.UUID;

@SuppressWarnings("unused")
public class JwtUtil {
    public static final long DEFAULT_TTL = 3600 * 24 * 7;
    public static final String KEY = "QuanQuan";
    public static final String ISSUER = "QuanQuan";

    public static final Logger LOGGER = LogManager.getLogger(JwtUtil.class);

    public static String getUUID() {
        return UUID.randomUUID().toString().replaceAll("-", "");
    }

    public static String createJwt(String subject) {
        return createJwt(subject, null);
    }

    public static String createJwt(String subject, Long ttlMills) {
        return createJwt(subject, ttlMills, getUUID());
    }

    public static String createJwt(String subject, Long ttlMills, String uuid) {
        return getJwtBuilder(subject, ttlMills, uuid).compact();
    }

    private static JwtBuilder getJwtBuilder(String subject, Long ttlMills, String uuid) {
        if (ttlMills == null) {
            ttlMills = DEFAULT_TTL * 1000;
        }
        return Jwts.builder()
                .setId(uuid)
                .setSubject(subject)
                .setIssuer(ISSUER)
                .setIssuedAt(new Date())
                .signWith(SignatureAlgorithm.HS256, createKey())
                .setExpiration(new Date(System.currentTimeMillis() + ttlMills));
    }

    public static SecretKey createKey() {
        byte[] decodedKey = Base64.getDecoder().decode(KEY);
        return new SecretKeySpec(decodedKey, "AES");
    }

    public static Claims parseJwt(String jwt) {
        try {
            return Jwts.parser()
                    .setSigningKey(createKey())
                    .parseClaimsJws(jwt)
                    .getBody();
        } catch (Exception e) {
            if (e instanceof ExpiredJwtException) {
                LOGGER.info("Expired JWT: {}", jwt);
                throw new BadCredentialsException(String.format("JWT %s is expired", jwt), e);
            }
            LOGGER.info("Invalid JWT: {}", jwt);
            throw new BadCredentialsException(String.format("JWT %s is invalid", jwt), e);
        }
    }
}
