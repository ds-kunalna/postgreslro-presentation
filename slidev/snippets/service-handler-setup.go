func main() {
	handler := lro.SetupHandler(
		"tooth-recognition",
		validateRequest,
		unmarshalResult,
	)

	handler.SetWhiteListServices(whiteListServices)

	customHandler := &customHandler{handler: handler}

	registerGrpcServer := func(s *grpc.Server) {
		toothrecognition.RegisterDSServiceServer(s, customHandler)
		logger.Infof("registered gRPC server for service: 'tooth-recognition'")
	}

	lro.StartLROService(registerGrpcServer, handler)
}
