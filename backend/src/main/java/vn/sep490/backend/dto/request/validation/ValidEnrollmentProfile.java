package vn.sep490.backend.dto.request.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.*;

@Documented
@Constraint(validatedBy = ValidEnrollmentProfileValidator.class)
@Target({ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidEnrollmentProfile {
    String message() default "Invalid enrollment profile data";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
