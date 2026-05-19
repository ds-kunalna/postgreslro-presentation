func main() {
    // 1. Create handler with validation
    handler := lro.SetupHandler(
        "tooth-recognition-lro",
        validateRequest,
        unmarshalResult,
    )

    // 2. Register gRPC & start
    lro.StartLROService(registerGrpcServer, handler)
}
