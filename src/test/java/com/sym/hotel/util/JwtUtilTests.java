package com.sym.hotel.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

public class JwtUtilTests {

    @Test
    void test(){
        String jwt = JwtUtil.createJwt("1");
        assertEquals("1", JwtUtil.parseJwt(jwt).getSubject());
    }
}
